import mongoose, { Schema, type Document, type Types } from 'mongoose'
import { ADMIN_ROLES, type AdminRole } from '../constants/index.js'
import { getRandomAvatarColor } from '../utils/avatarColor.js'

export interface IAdmin extends Document {
  name: string
  email: string
  passwordHash: string
  mobilePrefix: string
  mobile: string
  profileImage: { url: string; publicId: string }
  avatarColor: string
  role: AdminRole
  roleId: Types.ObjectId | null
  isSuperAdmin: boolean
  isActive: boolean
  tokenVersion: number
  lastLoginAt: Date | null
  createdBy: Types.ObjectId | null
  createdAt: Date
  updatedAt: Date
}

const adminSchema = new Schema<IAdmin>(
  {
    name: { type: String, default: 'Administrator', trim: true, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    mobilePrefix: { type: String, default: '+91', trim: true, maxlength: 8 },
    mobile: { type: String, default: '', trim: true, maxlength: 20 },
    profileImage: {
      url: { type: String, default: '' },
      publicId: { type: String, default: '' },
    },
    avatarColor: { type: String, default: () => getRandomAvatarColor() },
    role: { type: String, enum: ADMIN_ROLES, default: 'super_admin' },
    roleId: { type: Schema.Types.ObjectId, ref: 'Role', default: null },
    isSuperAdmin: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
    tokenVersion: { type: Number, default: 0 },
    lastLoginAt: { type: Date, default: null },
    createdBy: { type: Schema.Types.ObjectId, ref: 'Admin', default: null },
  },
  { timestamps: true }
)

adminSchema.index({ roleId: 1, isActive: 1 })
adminSchema.index({ isSuperAdmin: 1 })

export const Admin = mongoose.model<IAdmin>('Admin', adminSchema)
export default Admin
