import bcrypt from 'bcrypt';
import { connectDatabase, disconnectDatabase } from '../config/database.js';
import { CategoryModel } from '../modules/categories/models/Category.model.js';
import { TaskModel } from '../modules/tasks/models/Task.model.js';
import { UserModel } from '../modules/users/models/User.model.js';

const DEMO_EMAIL = process.env.DEMO_USER_EMAIL || 'demo@taskflow.ai';
const DEMO_PASSWORD = process.env.DEMO_USER_PASSWORD || 'DemoPass123!';
const DEMO_NAME = process.env.DEMO_USER_NAME || 'Demo User';

function daysFromNow(offsetDays: number): Date {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() + offsetDays);
  return d;
}

async function seed() {
  await connectDatabase();

  let user = await UserModel.findOne({ email: DEMO_EMAIL.toLowerCase() });
  if (!user) {
    const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 12);
    user = await UserModel.create({
      name: DEMO_NAME,
      email: DEMO_EMAIL.toLowerCase(),
      passwordHash,
    });
    console.log(`Created demo user: ${user.email}`);
  } else {
    console.log(`Using existing demo user: ${user.email}`);
  }

  // Idempotent reset for this dedicated demo account only
  await TaskModel.deleteMany({ userId: user._id });
  await CategoryModel.deleteMany({ userId: user._id });

  const categoryDefs = [
    { name: 'Development', color: '#6366f1' },
    { name: 'Learning', color: '#0ea5e9' },
    { name: 'Work', color: '#f59e0b' },
    { name: 'Personal', color: '#10b981' },
  ];

  const categories = await CategoryModel.insertMany(
    categoryDefs.map((c) => ({ ...c, userId: user!._id })),
  );
  const catByName = new Map(categories.map((c) => [c.name, c._id]));

  const tasks = [
    {
      title: 'Fix authentication edge cases on refresh',
      description: 'Verify cookie clearing when a revoked refresh token is presented.',
      status: 'completed',
      priority: 'high',
      categoryId: catByName.get('Development'),
      dueDate: daysFromNow(-4),
      completedAt: daysFromNow(-4),
    },
    {
      title: 'Configure MongoDB Atlas production indexes',
      description: 'Double-check compound indexes for task filtering and analytics aggregations.',
      status: 'completed',
      priority: 'high',
      categoryId: catByName.get('Development'),
      dueDate: daysFromNow(-3),
      completedAt: daysFromNow(-2),
    },
    {
      title: 'Complete TypeScript generics workshop',
      description: 'Finish exercises on conditional types and utility types.',
      status: 'completed',
      priority: 'medium',
      categoryId: catByName.get('Learning'),
      dueDate: daysFromNow(-2),
      completedAt: daysFromNow(-1),
    },
    {
      title: 'Submit weekly sprint status update',
      description: 'Summarize completed tickets, blockers, and next sprint goals.',
      status: 'completed',
      priority: 'low',
      categoryId: catByName.get('Work'),
      dueDate: daysFromNow(-1),
      completedAt: daysFromNow(0),
    },
    {
      title: 'Prepare SyncSaS assignment presentation',
      description: 'Record a 2-minute walkthrough covering auth, Kanban, analytics, and AI.',
      status: 'in_progress',
      priority: 'high',
      categoryId: catByName.get('Work'),
      dueDate: daysFromNow(-1), // overdue
      completedAt: null,
    },
    {
      title: 'Optimize dashboard chart responsiveness',
      description: 'Verify Recharts container sizing on mobile and tablet viewports.',
      status: 'in_progress',
      priority: 'medium',
      categoryId: catByName.get('Development'),
      dueDate: daysFromNow(0), // due today
      completedAt: null,
    },
    {
      title: 'Review Node.js security checklist',
      description: 'Audit helmet headers, CORS allowlist, and rate limiting rules.',
      status: 'in_progress',
      priority: 'high',
      categoryId: catByName.get('Learning'),
      dueDate: daysFromNow(1),
      completedAt: null,
    },
    {
      title: 'Plan weekend hiking trip',
      description: 'Check trail weather forecast and pack essentials.',
      status: 'todo',
      priority: 'low',
      categoryId: catByName.get('Personal'),
      dueDate: daysFromNow(4),
      completedAt: null,
    },
    {
      title: 'Refactor API error messages',
      description: 'Ensure all validation errors return clear, consistent JSON responses.',
      status: 'todo',
      priority: 'medium',
      categoryId: catByName.get('Development'),
      dueDate: daysFromNow(2),
      completedAt: null,
    },
    {
      title: 'Read MongoDB aggregation pipeline guide',
      description: 'Focus on $facet and $lookup optimization techniques.',
      status: 'todo',
      priority: 'medium',
      categoryId: catByName.get('Learning'),
      dueDate: daysFromNow(5),
      completedAt: null,
    },
    {
      title: 'Schedule team code review session',
      description: 'Walk through the modular monolith structure with peers.',
      status: 'todo',
      priority: 'high',
      categoryId: catByName.get('Work'),
      dueDate: daysFromNow(0), // due today
      completedAt: null,
    },
    {
      title: 'Renew gym membership',
      description: 'Compare annual vs quarterly plans before renewal date.',
      status: 'todo',
      priority: 'low',
      categoryId: catByName.get('Personal'),
      dueDate: daysFromNow(-2), // overdue
      completedAt: null,
    },
  ];

  await TaskModel.insertMany(tasks.map((t) => ({ ...t, userId: user!._id })));
  console.log(`Seeded ${categories.length} categories and ${tasks.length} tasks for ${user.email}`);
  await disconnectDatabase();
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
