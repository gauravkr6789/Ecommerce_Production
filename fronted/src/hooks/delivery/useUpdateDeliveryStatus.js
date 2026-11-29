import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";
import { updateDeliveryAction, sendDeliveryOtp, verifyDeliveryOtp } from "../../services/delivery/deliveryService.js";

export const useUpdateDeliveryStatus = () => {
  const client = useQueryClient();
  const refresh = () => {
    client.invalidateQueries({ queryKey: ["delivery"] });
    client.invalidateQueries({ queryKey: ["admin"] });
  };
  const action = useMutation({
    mutationFn: updateDeliveryAction,
    onSuccess: (data) => { toast.success(data.message || "Delivery updated"); refresh(); },
    onError: (e) => toast.error(e.response?.data?.message || "Unable to update delivery"),
  });
  const sendOtp = useMutation({
    mutationFn: sendDeliveryOtp,
    onSuccess: (data) => toast.success(data.message || "OTP sent"),
    onError: (e) => toast.error(e.response?.data?.message || "OTP email failed"),
  });
  const verifyOtp = useMutation({
    mutationFn: verifyDeliveryOtp,
    onSuccess: (data) => { toast.success(data.message || "Delivery completed"); refresh(); },
    onError: (e) => toast.error(e.response?.data?.message || "OTP verification failed"),
  });
  return { action, sendOtp, verifyOtp };
};
