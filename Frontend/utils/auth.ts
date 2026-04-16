export const getUserId = (user: any): string | undefined => {
  if (!user) return undefined;
  return user.id || user._id;
};

export const normalizeUser = (user: any): any => {
  if (!user) return user;
  const userId = getUserId(user);
  if (!userId) return user;
  return {
    ...user,
    id: userId,
    _id: userId,
  };
};

