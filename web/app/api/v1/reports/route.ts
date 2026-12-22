import { mutation } from '@/lib/api';
import { report } from '@/lib/services';

export const POST = mutation((user, b) => report(user.id, b.listingId, b.reason, b.details));
