import React, { useState, useEffect, useMemo } from 'react';
import { 
  Calendar, Clock, User, CheckCircle, Settings, LogOut, 
  PlusCircle, FileText, BarChart3, AlertCircle, Building, Monitor
} from 'lucide-react';

// --- Firebase Imports ---
import { initializeApp } from 'firebase/app';
import { 
  getAuth, signInAnonymously, signInWithCustomToken, 
  onAuthStateChanged, signOut,
  signInWithEmailAndPassword, createUserWithEmailAndPassword
} from 'firebase/auth';
import { 
  getFirestore, collection, doc, setDoc, updateDoc, 
  onSnapshot, addDoc 
} from 'firebase/firestore';

// --- Firebase Initialization ---
const firebaseConfig = {
  apiKey: "AIzaSyA_GmAVCqv3HpKJ9hUwe9BgDjClwZkhNb8",
  authDomain: "quanlycalive.firebaseapp.com",
  projectId: "quanlycalive",
  storageBucket: "quanlycalive.firebasestorage.app",
  messagingSenderId: "1051910041212",
  appId: "1:1051910041212:web:3f5b238ae28c1fe954e3f9",
  measurementId: "G-FXCBV815MY"
};

// Initialize Firebase
// const app = initializeApp(firebaseConfig);
// const analytics = getAnalytics(app);
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const appId = "TEAM-9CHUM-LIVE"; // Đặt tên ID tùy ý bạn


// --- Constants ---
const SHIFT_TYPES = [
  { id: 1, name: 'Ca 1 (09:00 - 12:00)', hours: 3 },
  { id: 2, name: 'Ca 2 (12:30 - 15:30)', hours: 3 },
  { id: 3, name: 'Ca 3 (16:00 - 19:00)', hours: 3 },
  { id: 4, name: 'Ca 4 (19:00 - 22:00)', hours: 3 },
];

export default function App() {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [shifts, setShifts] = useState([]);
  const [users, setUsers] = useState([]);
  const [loadingAuth, setLoadingAuth] = useState(true);

  // 1. Initialize Auth
  useEffect(() => {
    const initAuth = async () => {
      try {
        if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
          await signInWithCustomToken(auth, __initial_auth_token);
        } else {
          // Không tự động đăng nhập ẩn danh nữa, tắt loading để hiện Form đăng nhập
          setLoadingAuth(false);
        }
      } catch (error) {
        console.error('Auth init error:', error);
        setLoadingAuth(false);
      }
    };
    initAuth();

    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      if (!currentUser) setLoadingAuth(false);
    });
    return () => unsubscribe();
  }, []);

  // 2. Fetch User Profile
  useEffect(() => {
    if (!user) return;
    
    const profileRef = doc(db, 'artifacts', appId, 'public', 'data', 'users', user.uid);
    const unsubProfile = onSnapshot(profileRef, (docSnap) => {
      if (docSnap.exists()) {
        setProfile(docSnap.data());
      } else {
        setProfile(null);
      }
      setLoadingAuth(false);
    }, (err) => {
      console.error("Lỗi tải profile:", err);
      setLoadingAuth(false);
    });

    return () => unsubProfile();
  }, [user]);

  // 3. Fetch Public Data (Shifts & Users)
  useEffect(() => {
    if (!user || !profile) return;

    const shiftsRef = collection(db, 'artifacts', appId, 'public', 'data', 'shifts');
    const unsubShifts = onSnapshot(shiftsRef, (snap) => {
      setShifts(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    }, console.error);

    const usersRef = collection(db, 'artifacts', appId, 'public', 'data', 'users');
    const unsubUsers = onSnapshot(usersRef, (snap) => {
      setUsers(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    }, console.error);

    return () => {
      unsubShifts();
      unsubUsers();
    };
  }, [user, profile]);

  const handleLogout = async () => {
    await signOut(auth);
    // Reload trang để reset auth state
    window.location.reload(); 
  };

  if (loadingAuth) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 text-gray-600">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-lg font-medium">Đang tải hệ thống...</p>
        </div>
      </div>
    );
  }

  // Màn hình Đăng nhập / Đăng ký bằng Email
  if (!user) {
    return <AuthScreen />;
  }

  // Màn hình thiết lập tài khoản ban đầu (chỉ xuất hiện lần đầu sau khi đăng ký)
  if (!profile) {
    return <ProfileSetup uid={user.uid} />;
  }

  // Routing dựa trên Role
  return (
    <div className="min-h-screen bg-gray-100 font-sans text-gray-800">
      {/* Navbar */}
      <nav className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">
            <div className="flex items-center gap-2">
              <div className="bg-blue-600 text-white p-2 rounded-lg">
                <Calendar size={24} />
              </div>
              <span className="text-xl font-bold text-gray-900 hidden sm:block">
                ShiftMaster
              </span>
            </div>
            
            <div className="flex items-center gap-4">
              <div className="text-right hidden sm:block">
                <div className="text-sm font-semibold text-gray-900">{profile.name}</div>
                <div className="text-xs text-gray-500 capitalize">
                  {profile.role === 'admin' ? 'Quản lý' : 'Nhân viên'}
                </div>
              </div>
              <div className="h-8 w-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 font-bold border border-blue-200">
                {profile.name.charAt(0).toUpperCase()}
              </div>
              <button 
                onClick={handleLogout}
                className="text-gray-500 hover:text-red-600 transition-colors flex items-center gap-1"
                title="Đăng xuất"
              >
                <LogOut size={20} />
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {profile.role === 'admin' ? (
          <AdminDashboard shifts={shifts} users={users} user={user} />
        ) : (
          <EmployeeDashboard shifts={shifts} profile={profile} user={user} />
        )}
      </main>
    </div>
  );
}

/* =========================================
   COMPONENTS CHO LUỒNG XÁC THỰC & CHUNG
   ========================================= */

function ProfileSetup({ uid }) {
  const [name, setName] = useState('');
  const [role, setRole] = useState('employee');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    setIsSubmitting(true);
    try {
      const userRef = doc(db, 'artifacts', appId, 'public', 'data', 'users', uid);
      await setDoc(userRef, {
        uid,
        name: name.trim(),
        role: role,
        createdAt: new Date().toISOString()
      });
    } catch (error) {
      console.error("Lỗi tạo hồ sơ:", error);
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="max-w-md w-full bg-white rounded-xl shadow-lg p-8">
        <div className="text-center mb-8">
          <div className="mx-auto w-12 h-12 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center mb-4">
            <User size={24} />
          </div>
          <h2 className="text-2xl font-bold text-gray-900">Thiết lập tài khoản</h2>
          <p className="text-sm text-gray-500 mt-2">Vui lòng nhập thông tin để bắt đầu sử dụng hệ thống.</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Họ và Tên</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
              placeholder="Ví dụ: Nguyễn Văn A"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Vai trò</label>
            <div className="grid grid-cols-2 gap-4">
              <label className={`border rounded-lg p-4 flex flex-col items-center cursor-pointer transition-all ${role === 'employee' ? 'border-blue-500 bg-blue-50' : 'border-gray-200 hover:bg-gray-50'}`}>
                <input type="radio" name="role" value="employee" checked={role === 'employee'} onChange={() => setRole('employee')} className="sr-only" />
                <User size={24} className={role === 'employee' ? 'text-blue-600' : 'text-gray-400'} />
                <span className={`mt-2 font-medium ${role === 'employee' ? 'text-blue-700' : 'text-gray-600'}`}>Nhân viên</span>
              </label>
              
              <label className={`border rounded-lg p-4 flex flex-col items-center cursor-pointer transition-all ${role === 'admin' ? 'border-blue-500 bg-blue-50' : 'border-gray-200 hover:bg-gray-50'}`}>
                <input type="radio" name="role" value="admin" checked={role === 'admin'} onChange={() => setRole('admin')} className="sr-only" />
                <Settings size={24} className={role === 'admin' ? 'text-blue-600' : 'text-gray-400'} />
                <span className={`mt-2 font-medium ${role === 'admin' ? 'text-blue-700' : 'text-gray-600'}`}>Quản lý</span>
              </label>
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full bg-blue-600 text-white font-semibold py-3 px-4 rounded-lg hover:bg-blue-700 focus:ring-4 focus:ring-blue-200 transition-all disabled:opacity-70"
          >
            {isSubmitting ? 'Đang lưu...' : 'Hoàn tất'}
          </button>
        </form>
      </div>
    </div>
  );
}

function AuthScreen() {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (isLogin) {
        await signInWithEmailAndPassword(auth, email, password);
      } else {
        await createUserWithEmailAndPassword(auth, email, password);
      }
    } catch (err) {
      console.error(err);
      if (err.code === 'auth/email-already-in-use') setError('Email này đã được sử dụng.');
      else if (err.code === 'auth/invalid-credential') setError('Email hoặc mật khẩu không đúng.');
      else if (err.code === 'auth/weak-password') setError('Mật khẩu quá yếu (cần ít nhất 6 ký tự).');
      else setError('Lỗi: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="max-w-md w-full bg-white rounded-xl shadow-lg p-8">
        <div className="text-center mb-8">
          <div className="mx-auto w-12 h-12 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center mb-4">
            <User size={24} />
          </div>
          <h2 className="text-2xl font-bold text-gray-900">{isLogin ? 'Đăng nhập' : 'Đăng ký tài khoản'}</h2>
          <p className="text-sm text-gray-500 mt-2">Hệ thống Quản lý Ca làm việc</p>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-50 text-red-700 border border-red-200 rounded-lg text-sm text-center">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
              placeholder="nhanvien@congty.com"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Mật khẩu</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
              placeholder="••••••••"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-600 text-white font-semibold py-3 px-4 rounded-lg hover:bg-blue-700 focus:ring-4 focus:ring-blue-200 transition-all disabled:opacity-70"
          >
            {loading ? 'Đang xử lý...' : (isLogin ? 'Đăng nhập' : 'Đăng ký')}
          </button>
        </form>

        <div className="mt-6 text-center text-sm text-gray-600">
          {isLogin ? "Chưa có tài khoản? " : "Đã có tài khoản? "}
          <button 
            type="button"
            onClick={() => { setIsLogin(!isLogin); setError(''); }}
            className="text-blue-600 hover:underline font-semibold"
          >
            {isLogin ? 'Đăng ký ngay' : 'Đăng nhập'}
          </button>
        </div>
      </div>
    </div>
  );
}

const StatusBadge = ({ status }) => {
  const config = {
    registered: { color: 'bg-yellow-100 text-yellow-800 border-yellow-200', text: 'Chờ phân công' },
    assigned: { color: 'bg-blue-100 text-blue-800 border-blue-200', text: 'Đã phân công' },
    completed: { color: 'bg-green-100 text-green-800 border-green-200', text: 'Đã hoàn thành' }
  };
  const { color, text } = config[status] || config.registered;
  return (
    <span className={`px-2.5 py-1 rounded-full text-xs font-medium border ${color}`}>
      {text}
    </span>
  );
};

/* =========================================
   COMPONENTS DÀNH CHO NHÂN VIÊN
   ========================================= */

function EmployeeDashboard({ shifts, profile, user }) {
  const [activeTab, setActiveTab] = useState('schedule');
  const [reportingShift, setReportingShift] = useState(null);

  // Lọc ca làm của riêng user này, sắp xếp mới nhất lên đầu
  const myShifts = useMemo(() => {
    return shifts
      .filter(s => s.userId === user.uid)
      .sort((a, b) => new Date(b.date) - new Date(a.date));
  }, [shifts, user.uid]);

  // Thống kê tổng quan
  const stats = useMemo(() => {
    const completed = myShifts.filter(s => s.status === 'completed');
    return {
      totalHours: completed.reduce((sum, s) => sum + (Number(s.hoursWorked) || 0), 0),
      totalRevenue: completed.reduce((sum, s) => sum + (Number(s.revenue) || 0), 0),
      totalShifts: completed.length
    };
  }, [myShifts]);

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 flex items-center gap-4">
          <div className="p-4 bg-indigo-50 text-indigo-600 rounded-lg"><Clock size={28} /></div>
          <div>
            <p className="text-sm font-medium text-gray-500">Tổng giờ làm</p>
            <p className="text-2xl font-bold text-gray-900">{stats.totalHours} <span className="text-sm font-normal text-gray-500">giờ</span></p>
          </div>
        </div>
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 flex items-center gap-4">
          <div className="p-4 bg-emerald-50 text-emerald-600 rounded-lg"><BarChart3 size={28} /></div>
          <div>
            <p className="text-sm font-medium text-gray-500">Tổng doanh thu</p>
            <p className="text-2xl font-bold text-gray-900">{stats.totalRevenue.toLocaleString('vi-VN')} <span className="text-sm font-normal text-gray-500">VNĐ</span></p>
          </div>
        </div>
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 flex items-center gap-4">
          <div className="p-4 bg-blue-50 text-blue-600 rounded-lg"><CheckCircle size={28} /></div>
          <div>
            <p className="text-sm font-medium text-gray-500">Ca đã hoàn thành</p>
            <p className="text-2xl font-bold text-gray-900">{stats.totalShifts} <span className="text-sm font-normal text-gray-500">ca</span></p>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="flex border-b border-gray-200">
          <button 
            onClick={() => setActiveTab('schedule')}
            className={`px-6 py-4 text-sm font-medium transition-colors border-b-2 ${activeTab === 'schedule' ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
          >
            <div className="flex items-center gap-2"><FileText size={18}/> Lịch làm việc & Kết quả</div>
          </button>
          <button 
            onClick={() => setActiveTab('register')}
            className={`px-6 py-4 text-sm font-medium transition-colors border-b-2 ${activeTab === 'register' ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
          >
             <div className="flex items-center gap-2"><PlusCircle size={18}/> Đăng ký ca mới</div>
          </button>
        </div>

        <div className="p-6">
          {activeTab === 'schedule' && (
            <EmployeeScheduleList 
              shifts={myShifts} 
              onReport={(shift) => setReportingShift(shift)} 
            />
          )}
          {activeTab === 'register' && (
            <EmployeeRegisterShift 
              user={user} 
              myShifts={myShifts}
              onSuccess={() => setActiveTab('schedule')} 
            />
          )}
        </div>
      </div>

      {/* Report Modal */}
      {reportingShift && (
        <EmployeeReportModal 
          shift={reportingShift} 
          onClose={() => setReportingShift(null)} 
        />
      )}
    </div>
  );
}

function EmployeeRegisterShift({ user, myShifts, onSuccess }) {
  const [date, setDate] = useState('');
  const [shiftType, setShiftType] = useState(1);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Set min date to today
  const today = new Date().toISOString().split('T')[0];

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    
    if (!date) {
      setError('Vui lòng chọn ngày làm việc');
      return;
    }

    // Check duplicate
    const isDuplicate = myShifts.some(s => s.date === date && s.shiftType === shiftType);
    if (isDuplicate) {
      setError('Bạn đã đăng ký ca này vào ngày này rồi!');
      return;
    }

    setLoading(true);
    try {
      const shiftsRef = collection(db, 'artifacts', appId, 'public', 'data', 'shifts');
      await addDoc(shiftsRef, {
        userId: user.uid,
        date: date,
        shiftType: Number(shiftType),
        status: 'registered',
        createdAt: new Date().toISOString(),
        // Các trường do admin/nv điền sau:
        room: '',
        equipment: '',
        hoursWorked: 0,
        revenue: 0
      });
      
      setDate('');
      onSuccess();
    } catch (err) {
      console.error(err);
      setError('Có lỗi xảy ra khi đăng ký ca làm.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto">
      <h3 className="text-lg font-semibold text-gray-900 mb-6">Đăng ký ca làm việc mới</h3>
      {error && (
        <div className="mb-4 p-3 bg-red-50 text-red-700 border border-red-200 rounded-lg flex items-center gap-2 text-sm">
          <AlertCircle size={16} /> {error}
        </div>
      )}
      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Ngày làm việc</label>
          <input
            type="date"
            min={today}
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
            required
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Chọn Ca</label>
          <div className="space-y-2">
            {SHIFT_TYPES.map(shift => (
              <label 
                key={shift.id}
                className={`flex items-center p-3 border rounded-lg cursor-pointer transition-colors ${Number(shiftType) === shift.id ? 'border-blue-500 bg-blue-50' : 'border-gray-200 hover:bg-gray-50'}`}
              >
                <input 
                  type="radio" 
                  name="shift" 
                  value={shift.id} 
                  checked={Number(shiftType) === shift.id}
                  onChange={(e) => setShiftType(Number(e.target.value))}
                  className="w-4 h-4 text-blue-600 focus:ring-blue-500" 
                />
                <span className="ml-3 text-sm font-medium text-gray-900">{shift.name}</span>
              </label>
            ))}
          </div>
        </div>
        <button
          type="submit"
          disabled={loading}
          className="w-full bg-blue-600 text-white font-semibold py-3 px-4 rounded-lg hover:bg-blue-700 focus:ring-4 focus:ring-blue-200 transition-all disabled:opacity-70"
        >
          {loading ? 'Đang xử lý...' : 'Đăng ký ca làm'}
        </button>
      </form>
    </div>
  );
}

function EmployeeScheduleList({ shifts, onReport }) {
  if (shifts.length === 0) {
    return (
      <div className="text-center py-12 text-gray-500">
        <Calendar size={48} className="mx-auto text-gray-300 mb-4" />
        <p>Bạn chưa đăng ký ca làm nào.</p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm text-left text-gray-600">
        <thead className="text-xs text-gray-700 uppercase bg-gray-50 border-b border-gray-200">
          <tr>
            <th className="px-4 py-3">Ngày</th>
            <th className="px-4 py-3">Ca làm</th>
            <th className="px-4 py-3">Trạng thái</th>
            <th className="px-4 py-3">Thông tin phân công</th>
            <th className="px-4 py-3">Kết quả</th>
            <th className="px-4 py-3 text-right">Thao tác</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-200">
          {shifts.map(shift => {
            const shiftInfo = SHIFT_TYPES.find(s => s.id === shift.shiftType);
            const formattedDate = new Date(shift.date).toLocaleDateString('vi-VN');
            
            return (
              <tr key={shift.id} className="hover:bg-gray-50">
                <td className="px-4 py-4 font-medium text-gray-900 whitespace-nowrap">{formattedDate}</td>
                <td className="px-4 py-4">{shiftInfo?.name}</td>
                <td className="px-4 py-4"><StatusBadge status={shift.status} /></td>
                <td className="px-4 py-4">
                  {shift.status !== 'registered' ? (
                    <div className="text-xs space-y-1">
                      <div className="flex items-center gap-1 text-gray-600"><Building size={14}/> {shift.room || 'Chưa xếp'}</div>
                      <div className="flex items-center gap-1 text-gray-600"><Monitor size={14}/> {shift.equipment || 'Chưa xếp'}</div>
                    </div>
                  ) : (
                    <span className="text-xs text-gray-400 italic">Đang đợi quản lý xếp phòng</span>
                  )}
                </td>
                <td className="px-4 py-4">
                   {shift.status === 'completed' ? (
                     <div className="text-xs font-medium text-gray-700">
                       <p>{shift.hoursWorked} giờ</p>
                       <p className="text-emerald-600">{Number(shift.revenue).toLocaleString('vi-VN')} đ</p>
                     </div>
                   ) : '-'}
                </td>
                <td className="px-4 py-4 text-right">
                  {shift.status === 'assigned' && (
                    <button 
                      onClick={() => onReport(shift)}
                      className="text-white bg-indigo-600 hover:bg-indigo-700 font-medium rounded-lg text-xs px-3 py-1.5 focus:ring-2 focus:ring-indigo-300"
                    >
                      Báo cáo KQ
                    </button>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function EmployeeReportModal({ shift, onClose }) {
  const [hours, setHours] = useState('');
  const [revenue, setRevenue] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const docRef = doc(db, 'artifacts', appId, 'public', 'data', 'shifts', shift.id);
      await updateDoc(docRef, {
        hoursWorked: Number(hours),
        revenue: Number(revenue),
        status: 'completed',
        completedAt: new Date().toISOString()
      });
      onClose();
    } catch (err) {
      console.error(err);
      alert("Có lỗi khi lưu báo cáo!");
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-gray-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-6">
        <h3 className="text-lg font-bold text-gray-900 mb-1">Báo cáo kết quả làm việc</h3>
        <p className="text-sm text-gray-500 mb-6">
          Ngày {new Date(shift.date).toLocaleDateString('vi-VN')} - Ca {shift.shiftType}
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Số giờ làm thực tế</label>
            <input
              type="number"
              step="0.5"
              min="0"
              max="24"
              required
              value={hours}
              onChange={(e) => setHours(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
              placeholder="VD: 4"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Doanh thu tạo ra (VNĐ)</label>
            <input
              type="number"
              min="0"
              required
              value={revenue}
              onChange={(e) => setRevenue(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
              placeholder="VD: 1500000"
            />
          </div>
          
          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 font-medium"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 font-medium disabled:opacity-70"
            >
              {loading ? 'Đang lưu...' : 'Gửi báo cáo'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}


/* =========================================
   COMPONENTS DÀNH CHO ADMIN
   ========================================= */

function AdminDashboard({ shifts, users }) {
  const [activeTab, setActiveTab] = useState('assignments');
  const [assigningShift, setAssigningShift] = useState(null);

  // Tạo map user id -> name để hiển thị nhanh
  const userMap = useMemo(() => {
    return users.reduce((acc, u) => ({...acc, [u.uid]: u.name}), {});
  }, [users]);

  // Sắp xếp ca làm: Mới nhất lên đầu
  const sortedShifts = useMemo(() => {
    return [...shifts].sort((a, b) => new Date(b.date) - new Date(a.date));
  }, [shifts]);

  const registeredShifts = sortedShifts.filter(s => s.status === 'registered');

  return (
    <div className="space-y-6">
      
      {/* Banner Cảnh báo nếu có ca cần phân công */}
      {registeredShifts.length > 0 && (
        <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4 rounded-r-lg flex items-center justify-between">
          <div className="flex items-center">
            <AlertCircle className="text-yellow-600 mr-3" size={24} />
            <p className="text-yellow-800 font-medium text-sm">
              Có <span className="font-bold">{registeredShifts.length}</span> ca làm đang chờ quản lý phân công phòng và thiết bị.
            </p>
          </div>
          <button onClick={() => setActiveTab('assignments')} className="text-yellow-800 text-sm underline font-semibold">Xem ngay</button>
        </div>
      )}

      {/* Main Container */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="flex border-b border-gray-200">
          <button 
            onClick={() => setActiveTab('assignments')}
            className={`px-6 py-4 text-sm font-medium transition-colors border-b-2 flex items-center gap-2 ${activeTab === 'assignments' ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
          >
            Danh sách ca làm 
            {registeredShifts.length > 0 && (
              <span className="bg-red-500 text-white text-[10px] px-1.5 py-0.5 rounded-full">{registeredShifts.length}</span>
            )}
          </button>
          <button 
            onClick={() => setActiveTab('employees')}
            className={`px-6 py-4 text-sm font-medium transition-colors border-b-2 ${activeTab === 'employees' ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
          >
             <div className="flex items-center gap-2"><User size={18}/> Nhân sự & Thống kê</div>
          </button>
        </div>

        <div className="p-0">
          {activeTab === 'assignments' && (
            <AdminShiftList 
              shifts={sortedShifts} 
              userMap={userMap} 
              onAssign={(shift) => setAssigningShift(shift)} 
            />
          )}
          {activeTab === 'employees' && (
            <AdminEmployeeList users={users} shifts={shifts} />
          )}
        </div>
      </div>

      {/* Modal Phân công */}
      {assigningShift && (
        <AdminAssignModal 
          shift={assigningShift} 
          userName={userMap[assigningShift.userId]}
          onClose={() => setAssigningShift(null)} 
        />
      )}
    </div>
  );
}

function AdminShiftList({ shifts, userMap, onAssign }) {
  if (shifts.length === 0) {
    return (
      <div className="p-12 text-center text-gray-500">
        <Calendar size={48} className="mx-auto text-gray-300 mb-4" />
        <p>Chưa có ca làm nào trong hệ thống.</p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm text-left text-gray-600">
        <thead className="text-xs text-gray-700 uppercase bg-gray-50 border-b border-gray-200">
          <tr>
            <th className="px-6 py-4">Nhân viên</th>
            <th className="px-6 py-4">Thời gian</th>
            <th className="px-6 py-4">Trạng thái</th>
            <th className="px-6 py-4">Phân công</th>
            <th className="px-6 py-4">Kết quả làm việc</th>
            <th className="px-6 py-4 text-right">Thao tác</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-200">
          {shifts.map(shift => {
            const shiftInfo = SHIFT_TYPES.find(s => s.id === shift.shiftType);
            const isRegistered = shift.status === 'registered';
            
            return (
              <tr key={shift.id} className={`hover:bg-gray-50 transition-colors ${isRegistered ? 'bg-yellow-50/30' : ''}`}>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="font-semibold text-gray-900">{userMap[shift.userId] || 'Nhân viên ẩn danh'}</div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="text-gray-900 font-medium">{new Date(shift.date).toLocaleDateString('vi-VN')}</div>
                  <div className="text-xs text-gray-500">{shiftInfo?.name}</div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap"><StatusBadge status={shift.status} /></td>
                <td className="px-6 py-4">
                  {shift.status !== 'registered' ? (
                    <div className="text-xs space-y-1">
                      <div className="flex items-center gap-1"><Building size={14} className="text-gray-400"/> <span className="font-medium">{shift.room}</span></div>
                      <div className="flex items-center gap-1"><Monitor size={14} className="text-gray-400"/> <span>{shift.equipment}</span></div>
                    </div>
                  ) : (
                    <span className="text-xs text-gray-400">Chưa xếp</span>
                  )}
                </td>
                <td className="px-6 py-4">
                  {shift.status === 'completed' ? (
                     <div className="text-sm">
                       <span className="font-medium text-gray-900">{shift.hoursWorked}h</span>
                       <span className="mx-2 text-gray-300">|</span>
                       <span className="font-medium text-emerald-600">{Number(shift.revenue).toLocaleString('vi-VN')} đ</span>
                     </div>
                   ) : (
                     <span className="text-xs text-gray-400">-</span>
                   )}
                </td>
                <td className="px-6 py-4 text-right whitespace-nowrap">
                  {isRegistered && (
                    <button 
                      onClick={() => onAssign(shift)}
                      className="text-white bg-blue-600 hover:bg-blue-700 font-medium rounded-lg text-xs px-4 py-2 focus:ring-2 focus:ring-blue-300 shadow-sm"
                    >
                      Phân công ngay
                    </button>
                  )}
                  {shift.status === 'assigned' && (
                     <button 
                     onClick={() => onAssign(shift)}
                     className="text-gray-600 bg-white border border-gray-300 hover:bg-gray-50 font-medium rounded-lg text-xs px-3 py-1.5"
                   >
                     Sửa phân công
                   </button>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function AdminAssignModal({ shift, userName, onClose }) {
  const [room, setRoom] = useState(shift.room || '');
  const [equipment, setEquipment] = useState(shift.equipment || '');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const docRef = doc(db, 'artifacts', appId, 'public', 'data', 'shifts', shift.id);
      await updateDoc(docRef, {
        room: room,
        equipment: equipment,
        status: shift.status === 'registered' ? 'assigned' : shift.status, // Giữ nguyên status nếu đã assigned/completed mà chỉ sửa phòng
        assignedAt: new Date().toISOString()
      });
      onClose();
    } catch (err) {
      console.error(err);
      alert("Có lỗi khi lưu phân công!");
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-gray-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-6">
        <h3 className="text-lg font-bold text-gray-900 mb-1">
          {shift.status === 'registered' ? 'Phân công công việc' : 'Sửa phân công'}
        </h3>
        <div className="mb-6 text-sm text-gray-600 bg-gray-50 p-3 rounded-lg border border-gray-100">
          <p><span className="font-semibold">Nhân viên:</span> {userName}</p>
          <p><span className="font-semibold">Thời gian:</span> {new Date(shift.date).toLocaleDateString('vi-VN')} - Ca {shift.shiftType}</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Phòng làm việc</label>
            <input
              type="text"
              required
              value={room}
              onChange={(e) => setRoom(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
              placeholder="VD: Phòng Sale 1, Tầng 2"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Thiết bị cung cấp</label>
            <input
              type="text"
              required
              value={equipment}
              onChange={(e) => setEquipment(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
              placeholder="VD: Laptop Dell, Điện thoại IP"
            />
          </div>
          
          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 font-medium"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium disabled:opacity-70"
            >
              {loading ? 'Đang lưu...' : 'Lưu phân công'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function AdminEmployeeList({ users, shifts }) {
  // Lọc chỉ lấy những người là 'employee'
  const employees = users.filter(u => u.role === 'employee');

  return (
    <div className="overflow-x-auto p-4">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {employees.map(emp => {
          // Tính toán thống kê cho từng nhân viên
          const empShifts = shifts.filter(s => s.userId === emp.uid && s.status === 'completed');
          const totalHours = empShifts.reduce((sum, s) => sum + (Number(s.hoursWorked) || 0), 0);
          const totalRevenue = empShifts.reduce((sum, s) => sum + (Number(s.revenue) || 0), 0);
          const activeShifts = shifts.filter(s => s.userId === emp.uid && s.status !== 'completed').length;

          return (
            <div key={emp.uid} className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex items-center gap-4 mb-4">
                <div className="h-12 w-12 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 text-xl font-bold">
                  {emp.name.charAt(0).toUpperCase()}
                </div>
                <div>
                  <h4 className="font-bold text-gray-900 text-lg">{emp.name}</h4>
                  <p className="text-xs text-gray-500">Tham gia: {new Date(emp.createdAt).toLocaleDateString('vi-VN')}</p>
                </div>
              </div>

              <div className="space-y-3 pt-3 border-t border-gray-100">
                <div className="flex justify-between items-center text-sm">
                  <span className="text-gray-500">Tổng giờ làm:</span>
                  <span className="font-bold text-gray-900">{totalHours}h</span>
                </div>
                <div className="flex justify-between items-center text-sm">
                  <span className="text-gray-500">Tổng doanh thu:</span>
                  <span className="font-bold text-emerald-600">{totalRevenue.toLocaleString('vi-VN')} đ</span>
                </div>
                <div className="flex justify-between items-center text-sm">
                  <span className="text-gray-500">Ca đang/chờ làm:</span>
                  <span className="font-medium text-blue-600">{activeShifts} ca</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
      
      {employees.length === 0 && (
        <div className="text-center py-10 text-gray-500">
          Chưa có nhân viên nào trong hệ thống.
        </div>
      )}
    </div>
  );
}