import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  fetchAddresses,
  fetchCourierDeliveries,
  fetchOrder,
  fetchOrders,
  fetchProvinces,
  isDeliveryOpen,
} from "@/lib/orders-api";

export const ADDRESSES_KEY = ["addresses"] as const;
export const ORDERS_KEY = ["orders"] as const;

export const useProvinces = () =>
  useQuery({ queryKey: ["provinces"], queryFn: fetchProvinces, staleTime: 24 * 60 * 60_000 });

export const useAddresses = (enabled = true) =>
  useQuery({ queryKey: ADDRESSES_KEY, queryFn: fetchAddresses, enabled, staleTime: 30_000 });

export const useOrders = (page = 1, enabled = true) =>
  useQuery({
    queryKey: [...ORDERS_KEY, "list", page],
    queryFn: () => fetchOrders(page),
    enabled,
    placeholderData: keepPreviousData,
  });

/** Encomenda do cliente. Enquanto a entrega está em curso, actualiza-se a cada 15 segundos. */
export const useOrder = (number: string, enabled = true) =>
  useQuery({
    queryKey: [...ORDERS_KEY, "detail", number],
    queryFn: () => fetchOrder(number),
    enabled,
    refetchInterval: (query) =>
      isDeliveryOpen(query.state.data?.delivery?.status) ? 15_000 : false,
  });

export const useCourierDeliveries = (scope: "available" | "mine", enabled = true) =>
  useQuery({
    queryKey: ["courier", scope],
    queryFn: () => fetchCourierDeliveries(scope),
    enabled,
    refetchInterval: 20_000,
  });
