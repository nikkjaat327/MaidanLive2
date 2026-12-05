import { Router } from 'express';
import type { Request, Response } from 'express';
import { authenticate, type AuthenticatedRequest } from '../middleware/auth.ts';
import { PushSubscription } from '../models/PushSubscription.ts';
import { User } from '../models/User.ts';
import { getPublicVapidKey, sendWebPushToUser } from '../utils/webPush.ts';
import { sanitizeText } from '../utils/sanitize.ts';
import { invalidateAuthUserCache } from '../middleware/auth.ts';

const router = Router();

router.get('/push/vapid-public-key', (_req: Request, res: Response) => {
  try {
    const publicKey = getPublicVapidKey();
    res.json({ publicKey });
  } catch (err) {
    console.error('[Push] VAPID public key error:', err);
    res.status(500).json({ message: 'Failed to retrieve push key.' });
  }
});

router.post('/push/subscribe', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const platform = req.body?.platform === 'android' ? 'android' : 'web';
    const subObj = req.body?.subscription || req.body || {};
    const endpoint = String(subObj.endpoint || req.body?.deviceToken || '').trim();
    const p256dh = String(subObj.keys?.p256dh || '').trim();
    const auth = String(subObj.keys?.auth || '').trim();
    const deviceToken = sanitizeText(req.body?.deviceToken || '', 400);

    if (!endpoint || endpoint.length > 1500) {
      res.status(400).json({ message: 'Valid push subscription endpoint is required.' });
      return;
    }
    if (platform === 'web' && (!p256dh || !auth)) {
      res.status(400).json({ message: 'Web Push encryption keys (p256dh and auth) are required.' });
      return;
    }

    const userAgent = sanitizeText(req.headers['user-agent'] || '', 280);
    await PushSubscription.findOneAndUpdate(
      { endpoint },
      {
        $set: {
          userId: req.user!._id,
          endpoint,
          keys: { p256dh, auth },
          platform,
          deviceToken,
          userAgent,
        },
      },
      { upsert: true, new: true }
    );

    const user: any = await User.findById(req.user!._id);
    if (user) {
      user.notificationPreferences = {
        ...(user.notificationPreferences || {}),
        browserPushEnabled: true,
      };
      user.markModified?.('notificationPreferences');
      await user.save();
      invalidateAuthUserCache(user._id.toString());
    }

    res.status(201).json({ ok: true, subscribed: true });
  } catch (err) {
    console.error('[Push] Subscribe error:', err);
    res.status(500).json({ message: 'Failed to register push subscription.' });
  }
});

router.delete('/push/unsubscribe', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const endpoint = String(req.body?.endpoint || req.query?.endpoint || '').trim();
    if (endpoint) {
      await PushSubscription.deleteMany({ userId: req.user!._id, endpoint });
    } else {
      await PushSubscription.deleteMany({ userId: req.user!._id });
    }

    const remaining = await PushSubscription.countDocuments({ userId: req.user!._id });
    if (remaining === 0) {
      const user: any = await User.findById(req.user!._id);
      if (user) {
        user.notificationPreferences = {
          ...(user.notificationPreferences || {}),
          browserPushEnabled: false,
        };
        user.markModified?.('notificationPreferences');
        await user.save();
        invalidateAuthUserCache(user._id.toString());
      }
    }

    res.json({ ok: true, remaining });
  } catch (err) {
    console.error('[Push] Unsubscribe error:', err);
    res.status(500).json({ message: 'Failed to remove push subscription.' });
  }
});

router.post('/push/test', authenticate, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const result = await sendWebPushToUser(req.user!._id.toString(), {
      title: 'MaidanLive Alerts Enabled',
      body: 'You will now receive live score, match start, and chat alerts in the background.',
      url: '/notifications',
      tag: 'maidanlive-push-test',
    });
    res.json({ ok: true, ...result });
  } catch (err) {
    console.error('[Push] Test notification error:', err);
    res.status(500).json({ message: 'Failed to send test push notification.' });
  }
});

export default router;
