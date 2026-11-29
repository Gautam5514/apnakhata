import * as LocalAuthentication from 'expo-local-authentication';

export const biometricsReady = async () =>
  (await LocalAuthentication.hasHardwareAsync()) && (await LocalAuthentication.isEnrolledAsync());

export const authenticate = async (promptMessage) =>
  (await LocalAuthentication.authenticateAsync({ promptMessage })).success;
