import apiClient from './apiClient';
import type { LoginRequest, LoginResponse, AuthUser } from '../types/auth';

export const login = async (payload: LoginRequest) => {
  const { data } = await apiClient.post<LoginResponse>('/auth/login', payload);
  return data;
};

export const fetchProfile = async () => {
  const { data } = await apiClient.get<AuthUser>('/auth/me');
  return data;
};

