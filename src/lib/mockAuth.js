// Mock Authentication System for Development
class MockAuth {
    constructor() {
      this.currentUser = null;
      this.listeners = [];
    }
  
    // Mock user creation
    async createUserWithEmailAndPassword(email, password) {
      if (password.length < 6) {
        throw new Error('Password should be at least 6 characters');
      }
      
      const user = {
        uid: 'mock-uid-' + Date.now(),
        email: email,
        displayName: null,
        photoURL: null
      };
      
      this.currentUser = user;
      this.notifyListeners(user);
      return { user };
    }
  
    // Mock sign in
    async signInWithEmailAndPassword(email, password) {
      const user = {
        uid: 'mock-uid-' + Date.now(),
        email: email,
        displayName: null,
        photoURL: null
      };
      
      this.currentUser = user;
      this.notifyListeners(user);
      return { user };
    }
  
    // Mock Google sign in
    async signInWithPopup(provider) {
      const user = {
        uid: 'mock-uid-google-' + Date.now(),
        email: 'demo@gmail.com',
        displayName: 'Demo User',
        photoURL: 'https://images.pexels.com/photos/220453/pexels-photo-220453.jpeg?auto=compress&cs=tinysrgb&w=150'
      };
      
      this.currentUser = user;
      this.notifyListeners(user);
      return { user };
    }
  
    // Mock sign out
    async signOut() {
      this.currentUser = null;
      this.notifyListeners(null);
    }
  
    // Mock auth state listener
    onAuthStateChanged(callback) {
      this.listeners.push(callback);
      // Immediately call with current state
      setTimeout(() => callback(this.currentUser), 100);
      
      // Return unsubscribe function
      return () => {
        this.listeners = this.listeners.filter(listener => listener !== callback);
      };
    }
  
    notifyListeners(user) {
      this.listeners.forEach(listener => listener(user));
    }
  }
  
  // Create mock instances
  export const auth = new MockAuth();
  export const googleProvider = {}; // Mock provider
  export const db = {}; // Mock Firestore
  
  // Mock Firebase functions
  export const createUserWithEmailAndPassword = (auth, email, password) => 
    auth.createUserWithEmailAndPassword(email, password);
  
  export const signInWithEmailAndPassword = (auth, email, password) => 
    auth.signInWithEmailAndPassword(email, password);
  
  export const signInWithPopup = (auth, provider) => 
    auth.signInWithPopup(provider);
  
  export const signOut = (auth) => 
    auth.signOut();
  
  export const onAuthStateChanged = (auth, callback) => 
    auth.onAuthStateChanged(callback);