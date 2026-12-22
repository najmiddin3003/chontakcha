import { mutation } from '@/lib/api';
import { setFollow } from '@/lib/services';

export const POST = mutation((user, b) => setFollow(user.id, b.businessId, b.on));
