export const getSubjectsIncludes = () => {
  return {
    users: {
      select: {
        id: true,
        surname: true,
        name: true,
        email: true,
        username: true,
        role: true,
        avatarUrl: true,
        theme: true,
        createdAt: true,
        updatedAt: true,
      },
    },
    client_subjects: {
      include: {
        clients: false,
        subjects: false,
      },
    },
  };
};
