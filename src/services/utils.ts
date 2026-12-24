export const getServicesIncludes = () => {
  return {
    users: false,
    subject: true,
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
