import { mutation } from '@/lib/api';
import { setFavorite } from '@/lib/services';

export const POST = mutation((user, b) => setFavorite(user.id, b.listingId, b.on));
