import { createContext, useContext, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import axiosInstance from "../services/Axios";
import { toast } from "react-toastify";
import { connectSocket,disconnectSocket } from "../socket/socket";

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const queryClient = useQueryClient();

  // USER
  const { data: user, isLoading: userLoading, error: userError } = useQuery({
  queryKey: ["user"],
  queryFn: async () => {
    const res = await axiosInstance.get("/auth/me");
    return res.data.data.user;
  },
  enabled: !!localStorage.getItem("token"),
});

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (user && token) connectSocket(token);
  }, [user]);

  useEffect(() => {
    const handleExpired = () => {
      disconnectSocket();
      queryClient.clear();
      if (window.location.pathname !== "/login") window.location.assign("/login");
    };
    window.addEventListener("auth:expired", handleExpired);
    return () => window.removeEventListener("auth:expired", handleExpired);
  }, [queryClient]);

  useEffect(() => {
    if ([401, 403].includes(userError?.response?.status)) {
      disconnectSocket();
      localStorage.removeItem("token");
      queryClient.removeQueries({ queryKey: ["user"] });
    }
  }, [userError, queryClient]);

  // LOGIN
  const loginMutation = useMutation({
    mutationFn: async (data) => {
      const res=await axiosInstance.post('/auth/login',data)
      //console.log("LOGIN RESPONSE:", res.data);

  localStorage.setItem("token", res.data.data.token);

  //console.log("TOKEN AFTER SAVE:", localStorage.getItem("token"));

  return res.data.data.user;
    },
    onSuccess: (user) => {
      queryClient.setQueryData(["user"], user);
      toast.success("Login Success");
    },
  });

  // REGISTER
  const registerMutation = useMutation({
    mutationFn: async (data) => {
      return await axiosInstance.post("/auth/register", data);
    },
    onSuccess: () => toast.success("Account Created"),
  });

  // FORGOT
  const forgotMutation = useMutation({
    mutationFn: async (email) => {
      return await axiosInstance.post("/auth/forgot-password", {
        email,
      });
    },
  });

  // RESET
  const resetMutation = useMutation({
    mutationFn: async ({ token, password }) => {
      return await axiosInstance.post(
        `/auth/reset-password/${token}`,
        { password }
      );
    },
  });

  // GOOGLE CALLBACK HANDLER
  const googleLogin = async (token) => {
    localStorage.setItem("token", token);
    const response = await axiosInstance.get("/auth/me");
    const authenticatedUser = response.data.data.user;
    queryClient.setQueryData(["user"], authenticatedUser);
    connectSocket(token);
    return authenticatedUser;
  };

  // LOGOUT
  const logout = async () => {
    try {
      await axiosInstance.post("/auth/logout");
    } catch (error) {
      console.warn("Server logout could not be confirmed:", error.response?.data?.message || error.message);
    } finally {
      disconnectSocket();
      localStorage.removeItem("token");
      queryClient.clear();
      window.location.href = "/login";
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        userLoading,
        loginMutation,
        registerMutation,
        forgotMutation,
        resetMutation,
        googleLogin,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export default AuthContext