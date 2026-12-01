import React, { useEffect, useState } from "react";
import AuthContext from "./AuthContext";
import { auth } from "../../../../../Firebase/firebase.config";
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from "firebase/auth";

const googleProvider = new GoogleAuthProvider();

const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const runAuthAction = async (action) => {
    setLoading(true);
    try {
      return await action();
    } catch (err) {
      setLoading(false);
      throw err;
    }
  };

  const registerUser = (email, password) =>
    runAuthAction(() => createUserWithEmailAndPassword(auth, email, password));

  const signInUser = (email, password) =>
    runAuthAction(() => signInWithEmailAndPassword(auth, email, password));

  const signInWithGoogle = () =>
    runAuthAction(() => signInWithPopup(auth, googleProvider));

  const logOutUser = () =>
    runAuthAction(() => signOut(auth));

  const updateUserProfile = (profile) => {
    return updateProfile(auth.currentUser, profile);
  };

  const resetPassword = (email) => {
    return sendPasswordResetEmail(auth, email);
  };

  useEffect(() => {
    const unSubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setLoading(false);
    });
    return () => unSubscribe();
  }, []);

  const authInfo = {
    user,
    setUser,
    loading,
    registerUser,
    signInUser,
    signInWithGoogle,
    logOutUser,
    updateUserProfile,
    resetPassword,
  };

  return <AuthContext.Provider value={authInfo}>{children}</AuthContext.Provider>;
};

export default AuthProvider;
