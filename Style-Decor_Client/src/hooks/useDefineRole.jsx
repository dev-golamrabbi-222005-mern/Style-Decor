import { useQuery } from "@tanstack/react-query";
import useAuth from "./useAuth";
import useAxiosSecure from "./useAxiosSecure";

const useDefineRole = () => {
  const { user, loading } = useAuth();
  const axiosSecure = useAxiosSecure();

  const { data: roleData, isLoading } = useQuery({
    queryKey: ["role", user?.email],
    enabled: !loading && !!user?.email,
    queryFn: async () => {
      const userRes = await axiosSecure.get(
        `/users/role?email=${encodeURIComponent(user.email)}`
      );
      if (userRes.data?.role) {
        return userRes.data;
      }

      try {
        const decoratorRes = await axiosSecure.get(
          `/decorators/role?email=${encodeURIComponent(user.email)}`
        );
        return decoratorRes.data;
      } catch {
        return { role: "user", isDemo: Boolean(userRes.data?.isDemo) };
      }
    },
  });

  const resolvedRole = user ? roleData?.role || "user" : null;
  const isDemo = Boolean(user && roleData?.isDemo);

  return { role: resolvedRole, isDemo, isLoading, loading };
};

export default useDefineRole;
