// src/hooks/useAuth.js — Auth hook

import { useDispatch, useSelector } from 'react-redux';
import { loginUser, registerUser, logout } from '../redux/slices/authSlice';

/**
 * useAuth — Custom hook for authentication actions.
 * Abstracts Redux dispatch from component layer.
 */
const useAuth = () => {
  const dispatch = useDispatch();
  const { token, user, loading, error } = useSelector((s) => s.auth);

  return {
    token, user, loading, error,
    login:    (credentials) => dispatch(loginUser(credentials)),
    register: (data)        => dispatch(registerUser(data)),
    logout:   ()            => dispatch(logout()),
    isAdmin:  user?.role === 'ADMIN',
  };
};

export default useAuth;
