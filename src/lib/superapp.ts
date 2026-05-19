declare global {
  interface Window {
    flutter_inappwebview: any;
    SuperApp: typeof SuperAppSDK;
  }
}

const SuperAppSDK = {
  call: function (action: string, payload?: any): Promise<any> {
    return new Promise((resolve, reject) => {
      try {
        window.flutter_inappwebview
          .callHandler('SuperAppBridge', { action, payload })
          .then(resolve)
          .catch(reject);
      } catch (e) {
        resolve(mockResponses[action] || { error: 'Unknown action' });
      }
    });
  },
  auth: {
    getUser: () => SuperAppSDK.call('auth.getUser'),
  },
  ui: {
    showToast: (message: string) =>
      SuperAppSDK.call('ui.showToast', { message }),
    showAlert: (title: string, message: string) =>
      SuperAppSDK.call('ui.showAlert', { title, message }),
    showConfirm: (title: string, message: string) =>
      SuperAppSDK.call('ui.showConfirm', { title, message }),
  },
  location: {
    get: () => SuperAppSDK.call('location.get'),
  },
  payments: {
    charge: (amount: number, currency: string, description: string) =>
      SuperAppSDK.call('payments.charge', { amount, currency, description }),
  },
};

const mockResponses: Record<string, any> = {
  'auth.getUser': {
    id: 'usr_001',
    name: 'Mauricio Cantor',
    email: 'mauricio@superapp.com',
    avatar_url: 'https://i.pravatar.cc/150?img=8',
    role: 'admin',
  },
  'location.get': {
    lat: 4.7110,
    lng: -74.0721,
    accuracy: 10,
    city: 'Bogotá',
  },
};

export default SuperAppSDK;