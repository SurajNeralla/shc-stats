import { UserProfile } from '../types/cricket';
import { supabase, isSupabaseConfigured } from '../lib/supabase';

const LOCAL_USER_KEY = 'skyhigh_current_user';

export class AuthService {
  private static currentUser: UserProfile | null = null;

  public static getCurrentUser(): UserProfile {
    if (this.currentUser) return this.currentUser;

    const saved = localStorage.getItem(LOCAL_USER_KEY);
    if (saved) {
      try {
        this.currentUser = JSON.parse(saved);
        return this.currentUser!;
      } catch {}
    }

    // Default Scorer profile for instant out-of-the-box usage
    const defaultUser: UserProfile = {
      id: 'usr_official_scorer',
      email: 'scorer@skyhighcricket.com',
      fullName: 'Official Scorer',
      role: 'scorer'
    };
    this.setCurrentUser(defaultUser);
    return defaultUser;
  }

  public static setCurrentUser(user: UserProfile | null) {
    this.currentUser = user;
    if (user) {
      localStorage.setItem(LOCAL_USER_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(LOCAL_USER_KEY);
    }
  }

  public static switchRole(role: 'admin' | 'creator' | 'scorer' | 'spectator') {
    const user = this.getCurrentUser();
    const updated = { ...user, role };
    this.setCurrentUser(updated);
    return updated;
  }

  public static async login(email: string, role: 'admin' | 'creator' | 'scorer' | 'spectator' = 'scorer'): Promise<UserProfile> {
    if (isSupabaseConfigured) {
      try {
        const { data, error } = await supabase.auth.signInWithOtp({ email });
        if (error) console.warn('Supabase auth notice:', error.message);
      } catch (e) {
        console.warn('Supabase auth fallback to local');
      }
    }

    const name = email.split('@')[0];
    const user: UserProfile = {
      id: `usr_${Date.now()}`,
      email,
      fullName: name.charAt(0).toUpperCase() + name.slice(1),
      role
    };
    this.setCurrentUser(user);
    return user;
  }

  public static logout() {
    if (isSupabaseConfigured) {
      supabase.auth.signOut().catch(() => {});
    }
    this.setCurrentUser(null);
  }
}

