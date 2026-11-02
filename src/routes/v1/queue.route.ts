import express from 'express';
import { createBullBoard } from '@bull-board/api';
import { BullMQAdapter } from '@bull-board/api/bullMQAdapter';
import { ExpressAdapter } from '@bull-board/express';
import { authenticate } from '../../middlewares';
import { UserRightEnum } from '../../lib/enums';
import {
  getEmailQueue,
  getPdfQueue,
  getTelegramQueue,
  getGoogleSheetQueue,
  getStripeQueue,
  getCleanupQueue,
} from '../../queues/queues';

const serverAdapter = new ExpressAdapter();
serverAdapter.setBasePath('/v1/queues/admin');

createBullBoard({
  queues: [
    new BullMQAdapter(getEmailQueue()),
    new BullMQAdapter(getPdfQueue()),
    new BullMQAdapter(getTelegramQueue()),
    new BullMQAdapter(getGoogleSheetQueue()),
    new BullMQAdapter(getStripeQueue()),
    new BullMQAdapter(getCleanupQueue()),
  ],
  serverAdapter: serverAdapter,
});

const router = express.Router();
router.use('/', authenticate(UserRightEnum.MANAGE_USERS), serverAdapter.getRouter());

export default router;
