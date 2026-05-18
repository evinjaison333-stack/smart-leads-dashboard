import 'dotenv/config';
import mongoose from 'mongoose';
import { Lead } from '../models/Lead.js';
import { User } from '../models/User.js';
import { LeadSource, LeadStatus } from '../types/lead.types.js';
import { UserRole } from '../types/user.types.js';

const MONGO_URI = process.env.MONGO_URI ?? '';

if (!MONGO_URI) {
  console.error('MONGO_URI is not set');
  process.exit(1);
}

type SeedUserInput = {
  name: string;
  email: string;
  password: string;
  role: UserRole;
};

type SeedLeadInput = {
  name: string;
  email: string;
  status: LeadStatus;
  source: LeadSource;
};

const seedUsers: SeedUserInput[] = [
  {
    name: 'Admin User',
    email: 'admin@smartleads.local',
    password: 'Admin123!',
    role: UserRole.ADMIN,
  },
  {
    name: 'Sales User',
    email: 'sales@smartleads.local',
    password: 'Sales123!',
    role: UserRole.SALES,
  },
];

const seedLeads: SeedLeadInput[] = [
  {
    name: 'Alice Morgan',
    email: 'alice.morgan@example.com',
    status: LeadStatus.NEW,
    source: LeadSource.WEBSITE,
  },
  {
    name: 'Brian Lee',
    email: 'brian.lee@example.com',
    status: LeadStatus.CONTACTED,
    source: LeadSource.INSTAGRAM,
  },
  {
    name: 'Carla Santos',
    email: 'carla.santos@example.com',
    status: LeadStatus.QUALIFIED,
    source: LeadSource.REFERRAL,
  },
  {
    name: 'Dylan Price',
    email: 'dylan.price@example.com',
    status: LeadStatus.LOST,
    source: LeadSource.WEBSITE,
  },
  {
    name: 'Emma Chen',
    email: 'emma.chen@example.com',
    status: LeadStatus.NEW,
    source: LeadSource.REFERRAL,
  },
];

async function upsertUsers() {
  const users = [];

  for (const input of seedUsers) {
    const existing = await User.findOne({ email: input.email });

    if (existing) {
      existing.name = input.name;
      existing.role = input.role;
      existing.password = input.password;
      await existing.save();
      users.push(existing);
      continue;
    }

    const created = await User.create(input);
    users.push(created);
  }

  return users;
}

async function resetDemoLeads(createdBy: mongoose.Types.ObjectId) {
  await Lead.deleteMany({ createdBy });

  await Lead.insertMany(
    seedLeads.map((lead) => ({
      ...lead,
      createdBy,
    }))
  );
}

async function main() {
  await mongoose.connect(MONGO_URI);

  const users = await upsertUsers();
  const salesUser = users.find((user) => user.role === UserRole.SALES);

  if (!salesUser) {
    throw new Error('Sales user was not created');
  }

  await resetDemoLeads(salesUser._id);

  console.log('Seed complete');
  console.log('Admin: admin@smartleads.local / Admin123!');
  console.log('Sales: sales@smartleads.local / Sales123!');
  console.log(`Leads created for ${salesUser.email}: ${seedLeads.length}`);
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
