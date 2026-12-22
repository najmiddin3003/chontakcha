import { mutation } from '@/lib/api';
import { review } from '@/lib/services';

export const POST = mutation((user, b) => review(user.id, b.listingId, b.rating, b.body));
