export type TelegramMessageResponse = {
  ok: boolean;
  result: {
    message_id: number;
    from: {
      id: number;
      is_bot: boolean;
      first_name: string;
      username: string;
    };
    chat: {
      id: number;
      title: string;
      type: string;
      all_members_are_administrators: boolean;
      accepted_gift_types: {
        unlimited_gifts: boolean;
        limited_gifts: boolean;
        unique_gifts: boolean;
        premium_subscription: boolean;
      };
    };
    date: number;
    text: string;
  };
};
