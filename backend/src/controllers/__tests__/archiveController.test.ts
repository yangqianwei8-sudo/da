import type { Request } from 'express';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createRequest, createResponse } from 'node-mocks-http';

import * as archiveController from '../archiveController.js';
import * as archiveService from '../../services/archiveService.js';
import { HttpError } from '../../utils/httpError.js';

vi.mock('../../services/archiveService.js', () => ({
  listArchives: vi.fn(),
  getArchiveById: vi.fn(),
  createArchive: vi.fn(),
  updateArchive: vi.fn(),
  deleteArchive: vi.fn(),
  listArchiveVersions: vi.fn(),
  uploadArchiveVersion: vi.fn(),
}));

describe('archiveController', () => {
  const mockedService = vi.mocked(archiveService);

  beforeEach(() => {
    vi.useFakeTimers().setSystemTime(new Date('2024-06-01T10:00:00Z'));
  });

  afterEach(() => {
    vi.clearAllMocks();
    vi.useRealTimers();
  });

  describe('listArchives', () => {
    it('returns archives with parsed pagination and filters', async () => {
      const req = createRequest({
        method: 'GET',
        query: {
          page: '2',
          pageSize: '10',
          orderBy: 'createdDate',
          orderDirection: 'desc',
          search: '招标',
        },
      });
      const res = createResponse();
      const expected = { data: [], pagination: { total: 0 } };

      mockedService.listArchives.mockResolvedValue(expected);

      await archiveController.listArchives(req as never, res as never);

      expect(mockedService.listArchives).toHaveBeenCalledWith({
        pagination: expect.objectContaining({
          page: 2,
          pageSize: 10,
          skip: 10,
          take: 10,
          orderBy: 'createdDate',
          orderDirection: 'desc',
        }),
        filters: {
          search: '招标',
        },
      });
      expect(res.statusCode).toBe(200);
      expect(res._getJSONData()).toEqual(expected);
    });
  });

  describe('createArchive', () => {
    it('validates incoming payload and returns created archive', async () => {
      const req = createRequest({
        method: 'POST',
        body: {
          title: '项目初设图纸',
          primaryCategory: 'PROJECT',
          companyCode: 'WH',
          categoryId: '0f5eb050-d3fc-4990-820c-9b01a233e4e0',
          createdDate: '2024-05-20',
          projectId: null,
        },
      });
      const res = createResponse();
      const createdArchive = {
        id: 'archive-id',
        archiveNo: 'WH-2025001-01-002',
        ...req.body,
        createdDate: '2024-05-20T00:00:00.000Z',
        companyCode: 'WH',
        projectCode: '2025001',
        categoryCode: '01',
        sequenceNumber: 2,
      };

      mockedService.createArchive.mockResolvedValue(createdArchive);

      await archiveController.createArchive(req as never, res as never);

      expect(mockedService.createArchive).toHaveBeenCalledWith(
        expect.objectContaining({
          title: '项目初设图纸',
          primaryCategory: 'PROJECT',
          categoryId: '0f5eb050-d3fc-4990-820c-9b01a233e4e0',
          createdDate: new Date('2024-05-20T00:00:00.000Z'),
          companyCode: 'WH',
        }),
      );
      expect(res.statusCode).toBe(201);
      expect(res._getJSONData()).toEqual(createdArchive);
    });
  });

  describe('uploadArchiveVersion', () => {
    it('throws http error when file missing', async () => {
      const req = createRequest({
        method: 'POST',
        params: { id: 'archive-id' },
        body: {},
      });
      const res = createResponse();

      await expect(
        archiveController.uploadArchiveVersion(req as never, res as never),
      ).rejects.toBeInstanceOf(HttpError);

      expect(mockedService.uploadArchiveVersion).not.toHaveBeenCalled();
    });

    it('delegates upload to service with user context', async () => {
      const req = createRequest({
        method: 'POST',
        params: { id: 'archive-id' },
        body: { versionLabel: 'v2.0' },
      });
      const res = createResponse();

      const mockUser = { id: 'user-id', username: 'tester', roles: ['ARCHIVE_MANAGER'] };
      const file = {
        fieldname: 'file',
        originalname: 'archive.pdf',
        encoding: '7bit',
        mimetype: 'application/pdf',
        buffer: Buffer.from('dummy'),
        size: 5,
        stream: undefined,
        destination: undefined,
        filename: undefined,
        path: undefined,
      } as Express.Multer.File;

      const request = req as unknown as Request & {
        file?: Express.Multer.File;
        user?: typeof mockUser;
      };

      request.user = mockUser;
      request.file = file;

      const stored = { id: 'version-id', archiveId: 'archive-id', versionLabel: 'v2.0' };
      mockedService.uploadArchiveVersion.mockResolvedValue(stored);

      await archiveController.uploadArchiveVersion(request as never, res as never);

      expect(mockedService.uploadArchiveVersion).toHaveBeenCalledWith({
        archiveId: 'archive-id',
        file,
        versionLabel: 'v2.0',
        user: mockUser,
      });
      expect(res.statusCode).toBe(201);
      expect(res._getJSONData()).toEqual(stored);
    });
  });
});

