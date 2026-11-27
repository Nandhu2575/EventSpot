// MongoDB store (Mongoose). Same interface as store/memory.js.
import mongoose from 'mongoose';
import { escapeRegex } from '../validate.js';

const eventSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    description: { type: String, required: true },
    category: { type: String, required: true, index: true },
    location: { type: String, required: true },
    venue: { type: String, required: true },
    startsAt: { type: Date, required: true, index: true },
    price: { type: Number, default: 0 },
    capacity: { type: Number, required: true },
    imageUrl: { type: String, default: '' },
    hostUid: { type: String, required: true, index: true },
    hostName: String,
    hostEmail: String,
    status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending', index: true },
    reviewNote: { type: String, default: '' },
    reviewedBy: String,
    reviewedAt: Date,
  },
  { timestamps: { createdAt: true, updatedAt: true } },
);

const registrationSchema = new mongoose.Schema(
  {
    eventId: { type: String, required: true, index: true },
    uid: { type: String, required: true, index: true },
    name: String,
    email: String,
    ticketCode: { type: String, required: true },
    status: { type: String, enum: ['registered', 'checked_in'], default: 'registered' },
    checkedInAt: Date,
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);
registrationSchema.index({ eventId: 1, uid: 1 }, { unique: true });
registrationSchema.index({ eventId: 1, ticketCode: 1 }, { unique: true });

const Event = mongoose.models.Event || mongoose.model('Event', eventSchema);
const Registration = mongoose.models.Registration || mongoose.model('Registration', registrationSchema);

const toPlain = (doc) => {
  if (!doc) return null;
  const { _id, __v, ...rest } = doc;
  return { ...rest, id: String(_id) };
};
const validId = (id) => mongoose.isValidObjectId(id);

// Reuse one connection across serverless invocations.
let connecting = null;
export async function connectMongo(uri) {
  if (mongoose.connection.readyState === 1) return;
  if (!connecting) {
    connecting = mongoose.connect(uri, { serverSelectionTimeoutMS: 8000 }).catch((err) => {
      connecting = null;
      throw err;
    });
  }
  await connecting;
}

function buildQuery(f) {
  const q = {};
  if (f.status) q.status = f.status;
  if (f.hostUid) q.hostUid = f.hostUid;
  if (!f.includePast && f.status === 'approved') q.startsAt = { $gte: new Date() };
  if (f.category) q.category = f.category;
  if (f.price === 'free') q.price = 0;
  if (f.price === 'paid') q.price = { $gt: 0 };
  if (f.location) q.location = { $regex: escapeRegex(f.location), $options: 'i' };
  if (f.q) {
    const re = { $regex: escapeRegex(f.q), $options: 'i' };
    q.$or = [{ title: re }, { description: re }, { venue: re }, { location: re }];
  }
  return q;
}

export function createMongoStore() {
  return {
    async createEvent(data) {
      return toPlain((await Event.create(data)).toObject());
    },
    async getEvent(id) {
      if (!validId(id)) return null;
      return toPlain(await Event.findById(id).lean());
    },
    async listEvents(filters = {}) {
      const sort = filters.newestFirst ? { createdAt: -1 } : { startsAt: 1 };
      const docs = await Event.find(buildQuery(filters)).sort(sort).limit(200).lean();
      return docs.map(toPlain);
    },
    async updateEvent(id, patch) {
      if (!validId(id)) return null;
      return toPlain(await Event.findByIdAndUpdate(id, patch, { new: true }).lean());
    },
    async deleteEvent(id) {
      if (!validId(id)) return;
      await Event.findByIdAndDelete(id);
      await Registration.deleteMany({ eventId: id });
    },
    async countEvents() {
      const rows = await Event.aggregate([{ $group: { _id: '$status', n: { $sum: 1 } } }]);
      const out = { pending: 0, approved: 0, rejected: 0 };
      for (const r of rows) out[r._id] = r.n;
      return out;
    },
    async countRegistrations(eventIds) {
      const out = {};
      for (const id of eventIds) out[id] = { registered: 0, checkedIn: 0 };
      if (!eventIds.length) return out;
      const rows = await Registration.aggregate([
        { $match: { eventId: { $in: eventIds } } },
        {
          $group: {
            _id: '$eventId',
            registered: { $sum: 1 },
            checkedIn: { $sum: { $cond: [{ $eq: ['$status', 'checked_in'] }, 1, 0] } },
          },
        },
      ]);
      for (const r of rows) out[r._id] = { registered: r.registered, checkedIn: r.checkedIn };
      return out;
    },
    async createRegistration(data) {
      return toPlain((await Registration.create(data)).toObject());
    },
    async findRegistration(eventId, uid) {
      return toPlain(await Registration.findOne({ eventId, uid }).lean());
    },
    async findRegistrationByTicket(eventId, ticketCode) {
      return toPlain(await Registration.findOne({ eventId, ticketCode }).lean());
    },
    async updateRegistration(id, patch) {
      return toPlain(await Registration.findByIdAndUpdate(id, patch, { new: true }).lean());
    },
    async deleteRegistration(id) {
      await Registration.findByIdAndDelete(id);
    },
    async listRegistrationsForEvent(eventId) {
      return (await Registration.find({ eventId }).sort({ createdAt: 1 }).lean()).map(toPlain);
    },
    async listRegistrationsForUser(uid) {
      return (await Registration.find({ uid }).sort({ createdAt: -1 }).lean()).map(toPlain);
    },
    async registrationTrend({ eventIds = null, since }) {
      const match = { createdAt: { $gte: since } };
      if (eventIds) match.eventId = { $in: eventIds };
      const rows = await Registration.aggregate([
        { $match: match },
        { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, n: { $sum: 1 } } },
      ]);
      const out = {};
      for (const r of rows) out[r._id] = r.n;
      return out;
    },
  };
}
