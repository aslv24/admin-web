export type Checkin = {
  id: string;
  phone: string;
  status: string;
  locker_id: string | null;
  venue_id: string;
  payment_status: string;
  payment_method: string | null;
  amount: number;
  claim_token: string;
  item_photo: string | null;
  face_photo: string | null;
  created_at: string;
  updated_at: string;
  lockers?: {
    locker_number: number;
  };
};
