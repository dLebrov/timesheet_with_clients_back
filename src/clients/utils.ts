export const getClientIncludes = () => {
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
        subjects: true,
      },
    },
    records: {
      include: {
        clients: false,
        services: false,
        owner: false,
        series: false,
      },
    },
  };
};
