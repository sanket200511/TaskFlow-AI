import mongoose from 'mongoose';
import { TaskModel } from '../tasks/models/Task.model.js';

export class AnalyticsService {
  async getOverview(userId: string) {
    const ownerId = new mongoose.Types.ObjectId(userId);
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const endOfToday = new Date(startOfToday.getTime() + 24 * 60 * 60 * 1000 - 1);

    const [facetResult] = await TaskModel.aggregate([
      { $match: { userId: ownerId } },
      {
        $facet: {
          counts: [
            {
              $group: {
                _id: '$status',
                count: { $sum: 1 },
              },
            },
          ],
          overdue: [
            {
              $match: {
                status: { $ne: 'completed' },
                dueDate: { $lt: now, $ne: null },
              },
            },
            { $count: 'count' },
          ],
          dueToday: [
            {
              $match: {
                status: { $ne: 'completed' },
                dueDate: { $gte: startOfToday, $lte: endOfToday },
              },
            },
            { $sort: { priority: -1, dueDate: 1 } },
            { $limit: 5 },
          ],
          upcoming: [
            {
              $match: {
                status: { $ne: 'completed' },
                dueDate: { $gt: endOfToday },
              },
            },
            { $sort: { dueDate: 1 } },
            { $limit: 5 },
          ],
          recent: [{ $sort: { createdAt: -1 } }, { $limit: 5 }],
        },
      },
    ]);

    const statusCounts: Record<string, number> = { todo: 0, in_progress: 0, completed: 0 };
    for (const row of facetResult?.counts ?? []) {
      statusCounts[row._id as string] = row.count as number;
    }

    const total = statusCounts.todo + statusCounts.in_progress + statusCounts.completed;
    const completed = statusCounts.completed;
    const pending = statusCounts.todo;
    const inProgress = statusCounts.in_progress;
    const overdue = facetResult?.overdue?.[0]?.count ?? 0;
    const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;

    const mapBrief = (doc: {
      _id: mongoose.Types.ObjectId;
      title: string;
      status: string;
      priority: string;
      dueDate: Date | null;
      createdAt: Date;
    }) => ({
      id: doc._id.toString(),
      title: doc.title,
      status: doc.status,
      priority: doc.priority,
      dueDate: doc.dueDate ? doc.dueDate.toISOString() : null,
      createdAt: doc.createdAt.toISOString(),
    });

    return {
      total,
      completed,
      pending,
      inProgress,
      overdue,
      completionRate,
      dueToday: (facetResult?.dueToday ?? []).map(mapBrief),
      upcoming: (facetResult?.upcoming ?? []).map(mapBrief),
      recent: (facetResult?.recent ?? []).map(mapBrief),
    };
  }

  async getProductivity(userId: string) {
    const ownerId = new mongoose.Types.ObjectId(userId);
    const now = new Date();
    const sevenDaysAgo = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6);

    const rows = await TaskModel.aggregate([
      {
        $match: {
          userId: ownerId,
          status: 'completed',
          completedAt: { $gte: sevenDaysAgo },
        },
      },
      {
        $group: {
          _id: {
            $dateToString: { format: '%Y-%m-%d', date: '$completedAt' },
          },
          completed: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    const countByDate = new Map<string, number>();
    for (const row of rows) {
      countByDate.set(row._id as string, row.completed as number);
    }

    const dailyTrend = [];
    for (let i = 6; i >= 0; i -= 1) {
      const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      const key = date.toISOString().slice(0, 10);
      dailyTrend.push({
        date: key,
        label: date.toLocaleDateString('en-US', { weekday: 'short' }),
        completed: countByDate.get(key) ?? 0,
      });
    }

    const weeklyCompleted = dailyTrend.reduce((sum, d) => sum + d.completed, 0);

    return {
      dailyTrend,
      weeklyCompleted,
    };
  }

  async getDistribution(userId: string) {
    const ownerId = new mongoose.Types.ObjectId(userId);

    const [priorityRows, categoryRows] = await Promise.all([
      TaskModel.aggregate([
        { $match: { userId: ownerId } },
        { $group: { _id: '$priority', count: { $sum: 1 } } },
      ]),
      TaskModel.aggregate([
        { $match: { userId: ownerId } },
        { $group: { _id: '$categoryId', count: { $sum: 1 } } },
        {
          $lookup: {
            from: 'categories',
            localField: '_id',
            foreignField: '_id',
            as: 'category',
          },
        },
        {
          $project: {
            count: 1,
            name: {
              $ifNull: [{ $arrayElemAt: ['$category.name', 0] }, 'Uncategorized'],
            },
            color: {
              $ifNull: [{ $arrayElemAt: ['$category.color', 0] }, '#94a3b8'],
            },
          },
        },
        { $sort: { count: -1 } },
      ]),
    ]);

    const priorityMap: Record<string, number> = { high: 0, medium: 0, low: 0 };
    for (const row of priorityRows) {
      priorityMap[row._id as string] = row.count as number;
    }

    return {
      byPriority: [
        { name: 'High', value: priorityMap.high, color: '#ef4444' },
        { name: 'Medium', value: priorityMap.medium, color: '#f59e0b' },
        { name: 'Low', value: priorityMap.low, color: '#10b981' },
      ],
      byCategory: categoryRows.map((row) => ({
        name: row.name as string,
        value: row.count as number,
        color: row.color as string,
      })),
    };
  }
}

export const analyticsService = new AnalyticsService();
