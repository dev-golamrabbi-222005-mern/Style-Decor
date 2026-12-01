import axios from "axios";
import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import useAuth from "./useAuth";
import { auth } from "../../Firebase/firebase.config";

const axiosSecure = axios.create({
  baseURL:
    import.meta.env.VITE_API_URL ||
    "https://style-decor-server-six-amber.vercel.app",
});

// Attach current Firebase ID token cleanly without React useEffect timing races
axiosSecure.interceptors.request.use(
  async (config) => {
    const currentUser = auth?.currentUser;
    if (currentUser) {
      const token = await currentUser.getIdToken();
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

const useAxiosSecure = () => {
  const { logOutUser } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const resInterceptor = axiosSecure.interceptors.response.use(
      (response) => response,
      async (error) => {
        const statusCode = error.response?.status;
        if (statusCode === 401) {
          try {
            await logOutUser();
          } catch {
            // ignore signout cleanup failures
          }
          navigate("/auth/login");
        }
        return Promise.reject(error);
      }
    );

    return () => {
      axiosSecure.interceptors.response.eject(resInterceptor);
    };
  }, [logOutUser, navigate]);

  return axiosSecure;
};

export default useAxiosSecure;
