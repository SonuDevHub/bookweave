import mongoose, { Schema, type Document, type Types } from 'mongoose'

export interface IAuditLog extends Document {
  adminId: Types.ObjectId | null
  adminEmail: string
  action: string
  entityType: string
  entityId: string
  summary: string
  before: unknown
  after: unknown
  ip: string
  userAgent: string
  createdAt: Date
}

const auditLogSchema = new Schema<IAuditLog>(
  {
    adminId: { type: Schema.Types.ObjectId, ref: 'Admin', default: null },
    adminEmail: { type: String, default: '' },
    action: { type: String, required: true },
    entityType: { type: String, required: true },
    entityId: { type: String, default: '' },
    summary: { type: String, default: '' },
    before: { type: Schema.Types.Mixed, default: null },
    after: { type: Schema.Types.Mixed, default: null },
    ip: { type: String, default: '' },
    userAgent: { type: String, default: '' },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
)

auditLogSchema.index({ createdAt: -1 })
auditLogSchema.index({ entityType: 1, entityId: 1 })
auditLogSchema.index({ adminId: 1, createdAt: -1 })

export const AuditLog = mongoose.model<IAuditLog>('AuditLog', auditLogSchema)
export default AuditLog
