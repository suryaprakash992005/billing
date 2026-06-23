import React, { createContext, useContext, useState, useEffect } from 'react';
import { POSDatabase } from '../services/db';

export type UserRole = 'admin' | 'manager' | 'cashier';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatar: string;
  storeId: string;
}

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  login: (email: string, password: string, role: UserRole) => Promise<boolean>;
  logout: () => void;
  usersList: User[];
  addUser: (name: string, email: string, role: UserRole) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const SEED_USERS: User[] = [
  { id: 'usr-admin', name: 'Sophia Vercel', email: 'admin@apex.io', role: 'admin', avatar: 'https://api.dicebear.com/7.x/adventurer/svg?seed=Sophia', storeId: 'store-01' },
  { id: 'usr-manager', name: 'Marcus Sterling', email: 'manager@apex.io', role: 'manager', avatar: 'https://api.dicebear.com/7.x/adventurer/svg?seed=Marcus', storeId: 'store-01' },
  { id: 'usr-cashier', name: 'Alex Rivera', email: 'cashier@apex.io', role: 'cashier', avatar: 'https://api.dicebear.com/7.x/adventurer/svg?seed=Alex', storeId: 'store-01' },
];

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [usersList, setUsersList] = useState<User[]>([]);

  useEffect(() => {
    // Initial users fetch or seed
    const storedUsers = localStorage.getItem('pos_users');
    if (!storedUsers) {
      localStorage.setItem('pos_users', JSON.stringify(SEED_USERS));
      setUsersList(SEED_USERS);
    } else {
      setUsersList(JSON.parse(storedUsers));
    }

    // Persist login session
    const activeSession = localStorage.getItem('pos_session');
    if (activeSession) {
      setUser(JSON.parse(activeSession));
    }
  }, []);

  const login = async (email: string, password: string, role: UserRole): Promise<boolean> => {
    // Simple password check (simulated enterprise check)
    // admin -> admin123, manager -> manager123, cashier -> cashier123
    const expectedPassword = `${role}123`;
    if (password !== expectedPassword) {
      return false;
    }

    const matchedUser = usersList.find(u => u.email.toLowerCase() === email.toLowerCase() && u.role === role);
    if (!matchedUser) {
      return false;
    }

    setUser(matchedUser);
    localStorage.setItem('pos_session', JSON.stringify(matchedUser));
    
    // Log Audit action
    POSDatabase.logAction(matchedUser.id, matchedUser.name, matchedUser.role, 'USER_LOGIN', `Logged in successfully as ${role}`);
    return true;
  };

  const logout = () => {
    if (user) {
      POSDatabase.logAction(user.id, user.name, user.role, 'USER_LOGOUT', `Logged out successfully`);
    }
    setUser(null);
    localStorage.removeItem('pos_session');
  };

  const addUser = (name: string, email: string, role: UserRole) => {
    const newUsers = [
      ...usersList,
      {
        id: `usr-${Date.now()}`,
        name,
        email,
        role,
        avatar: `https://api.dicebear.com/7.x/adventurer/svg?seed=${name}`,
        storeId: 'store-01'
      }
    ];
    setUsersList(newUsers);
    localStorage.setItem('pos_users', JSON.stringify(newUsers));
    
    if (user) {
      POSDatabase.logAction(user.id, user.name, user.role, 'USER_ADD', `Added user ${name} with role ${role}`);
    }
  };

  return (
    <AuthContext.Provider value={{ user, isAuthenticated: !!user, login, logout, usersList, addUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
