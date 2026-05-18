import { Request, Response } from 'express';
import { Lead } from '../models/Lead.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { paginatedResponse, successResponse } from '../utils/ApiResponse.js';
import { FilterQuery } from 'mongoose';
import { ILead } from '../types/lead.types.js';
import { Parser } from '@json2csv/plainjs';
import { ApiError } from '../utils/ApiError.js';

export const getLeads = asyncHandler(async (req: Request, res: Response) => {
  const {
    status,
    source,
    search,
    sort = 'latest',
    page = '1',
    limit = '10',
  } = req.query;

  const query: FilterQuery<ILead> = {};
  if (status) query.status = status;
  if (source) query.source = source;
  if (search) {
    query.$or = [
      { name: { $regex: String(search), $options: 'i' } },
      { email: { $regex: String(search), $options: 'i' } },
    ];
  }

  const sortOrder = sort === 'oldest' ? 1 : -1;
  const pageNum = parseInt(page as string, 10) || 1;
  const limitNum = Math.min(parseInt(limit as string, 10) || 10, 100);

  const [leads, total] = await Promise.all([
    Lead.find(query)
      .sort({ createdAt: sortOrder })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
      .populate('createdBy', 'name email')
      .lean(),
    Lead.countDocuments(query),
  ]);

  res.status(200).json(paginatedResponse(leads, total, pageNum, limitNum));
});

export const exportLeadsCsv = asyncHandler(async (req: Request, res: Response) => {
  const { status, source, search } = req.query;

  const query: FilterQuery<ILead> = {};
  if (status) query.status = status;
  if (source) query.source = source;
  if (search) {
    query.$or = [
      { name: { $regex: String(search), $options: 'i' } },
      { email: { $regex: String(search), $options: 'i' } },
    ];
  }

  const leads = await Lead.find(query).sort({ createdAt: -1 }).lean();

  const fields = ['name', 'email', 'status', 'source', 'createdAt'];
  const parser = new Parser({ fields });
  const csv = parser.parse(leads as Record<string, unknown>[]);

  res.header('Content-Type', 'text/csv');
  res.attachment(`leads-${Date.now()}.csv`);
  res.send(csv);
});

export const createLead = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new ApiError(401, 'Not authenticated');
  const lead = await Lead.create({
    ...req.body,
    createdBy: req.user._id,
  });
  const populated = await Lead.findById(lead._id)
    .populate('createdBy', 'name email')
    .lean();
  res.status(201).json(successResponse(populated, 'Lead created'));
});

export const getLeadById = asyncHandler(async (req: Request, res: Response) => {
  const lead = await Lead.findById(req.params.id)
    .populate('createdBy', 'name email')
    .lean();
  if (!lead) throw new ApiError(404, 'Lead not found');
  res.status(200).json(successResponse(lead));
});

export const updateLead = asyncHandler(async (req: Request, res: Response) => {
  const lead = await Lead.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  })
    .populate('createdBy', 'name email')
    .lean();
  if (!lead) throw new ApiError(404, 'Lead not found');
  res.status(200).json(successResponse(lead, 'Lead updated'));
});

export const deleteLead = asyncHandler(async (req: Request, res: Response) => {
  const lead = await Lead.findByIdAndDelete(req.params.id);
  if (!lead) throw new ApiError(404, 'Lead not found');
  res.status(200).json(successResponse(null, 'Lead deleted'));
});
