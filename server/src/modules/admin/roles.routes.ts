import { Router } from 'express'
import { z } from 'zod'
import {
  ADMIN_MODULE_META,
  Role,
  type AdminAction,
  type AdminModule,
} from '../../models/Role.js'
import { Admin } from '../../models/Admin.js'
import { asyncHandler } from '../../utils/asyncHandler.js'
import { AppError } from '../../utils/AppError.js'
import { slugify } from '../../utils/slugify.js'
import { escapeRegex } from '../../utils/security.js'
import { requirePermission } from '../../middleware/adminAuth.js'
import { validate } from '../../middleware/validate.js'
import { recordAuditLog } from '../../middleware/auditLog.js'

const VALID_ACTIONS_BY_MODULE = new Map<string, Set<string>>(
  ADMIN_MODULE_META.map((m) => [m.key, new Set<string>(m.actions)])
)

function sanitizePermissions(input: Record<string, string[]> | undefined): Record<AdminModule, AdminAction[]> {
  const result = {} as Record<AdminModule, AdminAction[]>
  for (const mod of ADMIN_MODULE_META) {
    const allowedSet = VALID_ACTIONS_BY_MODULE.get(mod.key)!
    const provided = Array.isArray(input?.[mod.key]) ? input![mod.key] : []
    result[mod.key] = [...new Set(provided.filter((a) => allowedSet.has(a)))] as AdminAction[]
  }
  return result
}

const createRoleSchema = z.object({
  name: z.string().trim().min(2).max(80),
  description: z.string().trim().max(300).optional().default(''),
  isActive: z.boolean().optional().default(true),
  permissions: z.record(z.string(), z.array(z.string())).optional().default({}),
})

const updateRoleSchema = createRoleSchema.partial()

const router = Router()

router.get(
  '/modules',
  requirePermission('roles', 'view'),
  (_req, res) => {
    return res.status(200).json({ success: true, data: ADMIN_MODULE_META })
  }
)

router.get(
  '/',
  requirePermission('roles', 'view'),
  asyncHandler(async (req, res) => {
    const search = String(req.query.search || req.query.q || '').trim()
    const isActive = req.query.isActive
    const page = Math.max(1, Number(req.query.page || 1))
    const limit = Math.min(100, Math.max(1, Number(req.query.limit || 20)))

    const filter: Record<string, unknown> = {}
    if (search) {
      const rx = new RegExp(escapeRegex(search), 'i')
      filter.$or = [{ name: rx }, { description: rx }, { slug: rx }]
    }
    if (isActive === 'true' || isActive === 'false') {
      filter.isActive = isActive === 'true'
    }

    const [roles, totalCount, counts] = await Promise.all([
      Role.find(filter)
        .sort({ isSystem: -1, createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Role.countDocuments(filter),
      Admin.aggregate([
        { $match: { roleId: { $ne: null } } },
        { $group: { _id: '$roleId', count: { $sum: 1 } } },
      ]),
    ])

    const countMap = new Map(counts.map((c) => [String(c._id), Number(c.count)]))
    const data = roles.map((r) => ({
      ...r,
      adminCount: countMap.get(String(r._id)) || 0,
      permissionCount: Object.values(r.permissions || {}).reduce(
        (acc, list) => acc + (Array.isArray(list) ? list.length : 0),
        0
      ),
    }))

    return res.status(200).json({ success: true, data, totalCount, page, limit })
  })
)

router.get(
  '/:id',
  requirePermission('roles', 'view'),
  asyncHandler(async (req, res) => {
    const role = await Role.findById(req.params.id).lean()
    if (!role) throw AppError.notFound('Role not found.')

    const admins = await Admin.find({ roleId: role._id })
      .select('name email isActive profileImage avatarColor lastLoginAt createdAt')
      .sort({ createdAt: -1 })
      .lean()

    return res.status(200).json({
      success: true,
      data: {
        ...role,
        adminCount: admins.length,
        assignedAdmins: admins,
      },
    })
  })
)

router.post(
  '/',
  requirePermission('roles', 'create'),
  validate(createRoleSchema),
  asyncHandler(async (req, res) => {
    const slug = slugify(req.body.name)
    const exists = await Role.exists({
      $or: [{ name: { $regex: `^${escapeRegex(req.body.name)}$`, $options: 'i' } }, { slug }],
    })
    if (exists) throw AppError.conflict('A role with this name already exists.')

    const role = await Role.create({
      name: req.body.name,
      slug,
      description: req.body.description,
      isActive: req.body.isActive,
      isSystem: false,
      permissions: sanitizePermissions(req.body.permissions),
      createdBy: req.admin!.id,
    })

    await recordAuditLog(req, {
      action: 'role.create',
      entityType: 'role',
      entityId: String(role._id),
      summary: `Created role "${role.name}"`,
      after: { name: role.name, permissions: role.permissions },
    })

    return res.status(201).json({ success: true, message: 'Role created successfully.', data: role })
  })
)

router.patch(
  '/:id',
  requirePermission('roles', 'edit'),
  validate(updateRoleSchema),
  asyncHandler(async (req, res) => {
    const role = await Role.findById(req.params.id)
    if (!role) throw AppError.notFound('Role not found.')
    if (role.isSystem) {
      throw AppError.badRequest('System Super Admin role cannot be modified.')
    }

    if (req.body.name && req.body.name !== role.name) {
      const slug = slugify(req.body.name)
      const dup = await Role.exists({ _id: { $ne: role._id }, slug })
      if (dup) throw AppError.conflict('Another role with this name already exists.')
      role.name = req.body.name
      role.slug = slug
    }
    if (req.body.description !== undefined) role.description = req.body.description
    if (req.body.isActive !== undefined) role.isActive = req.body.isActive
    if (req.body.permissions !== undefined) {
      role.permissions = sanitizePermissions(req.body.permissions)
    }

    await role.save()

    await recordAuditLog(req, {
      action: 'role.update',
      entityType: 'role',
      entityId: String(role._id),
      summary: `Updated role "${role.name}"`,
    })

    return res.status(200).json({ success: true, message: 'Role updated successfully.', data: role })
  })
)

router.delete(
  '/:id',
  requirePermission('roles', 'delete'),
  asyncHandler(async (req, res) => {
    const role = await Role.findById(req.params.id)
    if (!role) throw AppError.notFound('Role not found.')
    if (role.isSystem) throw AppError.badRequest('System Super Admin role cannot be deleted.')

    const assignedCount = await Admin.countDocuments({ roleId: role._id })
    if (assignedCount > 0) {
      throw AppError.badRequest(
        `Cannot delete role while ${assignedCount} sub-admin(s) are assigned to it.`
      )
    }

    await role.deleteOne()

    await recordAuditLog(req, {
      action: 'role.delete',
      entityType: 'role',
      entityId: String(req.params.id),
      summary: `Deleted role "${role.name}"`,
    })

    return res.status(200).json({ success: true, message: 'Role deleted successfully.' })
  })
)

export default router
