import React, { useState, useEffect, useMemo } from 'react';
import { 
  Calendar, Clock, User, CheckCircle, Settings, LogOut, 
  PlusCircle, FileText, BarChart3, AlertCircle, Building, Monitor
} from 'lucide-react';

// --- Firebase Imports ---
import { initializeApp } from 'firebase/app';
import { 
  getAuth, signInWithCustomToken, 
  onAuthStateChanged, signOut,
  signInWithEmailAndPassword, createUserWithEmailAndPassword,
  sendPasswordResetEmail
} from 'firebase/auth';
import { 
  getFirestore, collection, doc, setDoc, updateDoc, 
  onSnapshot, addDoc, deleteDoc 
} from 'firebase/firestore';

// --- Firebase Initialization ---
const firebaseConfig = {
    apiKey: "AIzaSyDeSM-IMS7Qg8WQpetOdrM6SV5WBwaElRo",
    authDomain: "chuml-393be.firebaseapp.com",
    projectId: "chuml-393be",
    storageBucket: "chuml-393be.firebasestorage.app",
    messagingSenderId: "729225038671",
    appId: "1:729225038671:web:f7a61b498d82fc2cca133a",
    measurementId: "G-1RQ1GY1MJS"
  };
  
  // Initialize Firebase
  // const app = initializeApp(firebaseConfig);
  // const analytics = getAnalytics(app);
  const app = initializeApp(firebaseConfig);
  const auth = getAuth(app);
  const db = getFirestore(app);
  const appId = "TEAM-9CHUM-LIVE"; // Đặt tên ID tùy ý bạn
// ========================================================
// CẤU HÌNH ADMIN TẠI ĐÂY (Thay bằng email thật của bạn)
// ========================================================
const ADMIN_EMAIL = 'nghoaithuong67@gmail.com'; 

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
    return <ProfileSetup uid={user.uid} email={user.email} />;
  }

  // Khóa tài khoản
  if (profile.isLocked) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 text-gray-900 flex-col gap-4 text-center px-4">
        <AlertCircle size={64} className="text-red-500" />
        <h2 className="text-3xl font-bold">Tài khoản đã bị khóa</h2>
        <p className="text-gray-600">Tài khoản của bạn đã bị Quản trị viên vô hiệu hóa. Vui lòng liên hệ bộ phận Quản lý để được hỗ trợ.</p>
        <button onClick={handleLogout} className="mt-4 bg-gray-200 hover:bg-gray-300 text-gray-800 px-6 py-2 rounded-lg font-medium transition">Đăng xuất</button>
      </div>
    );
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
          <AdminDashboard shifts={shifts} users={users} />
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

function ProfileSetup({ uid, email }) {
  const [name, setName] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    setIsSubmitting(true);
    try {
      const userRef = doc(db, 'artifacts', appId, 'public', 'data', 'users', uid);
      
      // Feature: Kiểm tra email cứng để cấp quyền Admin, người khác auto Employee
      const role = email === ADMIN_EMAIL ? 'admin' : 'employee';

      await setDoc(userRef, {
        uid,
        email: email,
        name: name.trim(),
        role: role,
        hourlyRate: 25000, // Lương mặc định 25k/giờ
        isLocked: false,   // Mặc định tài khoản mở khóa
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
          <h2 className="text-2xl font-bold text-gray-900">Hoàn tất hồ sơ</h2>
          <p className="text-sm text-gray-500 mt-2">
            Hệ thống nhận diện bạn là: <strong className="text-blue-600">{email === ADMIN_EMAIL ? 'Quản trị viên (Admin)' : 'Nhân viên'}</strong>
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Họ và Tên của bạn</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
              placeholder="Ví dụ: Nguyễn Văn A"
            />
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full bg-blue-600 text-white font-semibold py-3 px-4 rounded-lg hover:bg-blue-700 focus:ring-4 focus:ring-blue-200 transition-all disabled:opacity-70"
          >
            {isSubmitting ? 'Đang lưu...' : 'Vào hệ thống'}
          </button>
        </form>
      </div>
    </div>
  );
}

function AuthScreen() {
  const [isLogin, setIsLogin] = useState(true);
  const [isForgotPassword, setIsForgotPassword] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMsg('');
    setLoading(true);
    try {
      if (isForgotPassword) {
        await sendPasswordResetEmail(auth, email);
        setMsg('Đã gửi link khôi phục mật khẩu. Vui lòng kiểm tra hộp thư email của bạn!');
      } else if (isLogin) {
        await signInWithEmailAndPassword(auth, email, password);
      } else {
        await createUserWithEmailAndPassword(auth, email, password);
      }
    } catch (err) {
      console.error(err);
      if (err.code === 'auth/email-already-in-use') setError('Email này đã được sử dụng.');
      else if (err.code === 'auth/invalid-credential') setError('Email hoặc mật khẩu không đúng.');
      else if (err.code === 'auth/weak-password') setError('Mật khẩu quá yếu (cần ít nhất 6 ký tự).');
      else setError('Lỗi hệ thống: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  if (isForgotPassword) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
        <div className="max-w-md w-full bg-white rounded-xl shadow-lg p-8">
          <h2 className="text-2xl font-bold text-center mb-6 text-gray-900">Khôi phục mật khẩu</h2>
          {error && <div className="mb-4 p-3 bg-red-50 text-red-700 border border-red-200 rounded-lg text-sm text-center">{error}</div>}
          {msg && <div className="mb-4 p-3 bg-green-50 text-green-700 border border-green-200 rounded-lg text-sm text-center">{msg}</div>}
          
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Nhập Email của bạn</label>
              <input type="email" required value={email} onChange={(e)=>setEmail(e.target.value)} className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" placeholder="nhanvien@congty.com" />
            </div>
            <button type="submit" disabled={loading} className="w-full bg-blue-600 text-white font-semibold py-3 rounded-lg hover:bg-blue-700 disabled:opacity-70">
              {loading ? 'Đang gửi...' : 'Gửi email khôi phục'}
            </button>
          </form>
          <div className="mt-6 text-center">
            <button onClick={() => { setIsForgotPassword(false); setError(''); setMsg(''); }} className="text-gray-500 hover:text-gray-800 hover:underline text-sm font-medium">Quay lại Đăng nhập</button>
          </div>
        </div>
      </div>
    );
  }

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

        <form onSubmit={handleSubmit} className="space-y-5">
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

        <div className="mt-5 flex justify-between items-center text-sm">
          {isLogin && (
            <button type="button" onClick={() => {setIsForgotPassword(true); setError('');}} className="text-gray-500 hover:text-blue-600 hover:underline">Quên mật khẩu?</button>
          )}
          <div className="text-gray-600 ml-auto">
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

  const myShifts = useMemo(() => {
    return shifts
      .filter(s => s.userId === user.uid)
      .sort((a, b) => new Date(b.date) - new Date(a.date));
  }, [shifts, user.uid]);

  const stats = useMemo(() => {
    const completed = myShifts.filter(s => s.status === 'completed');
    const totalHours = completed.reduce((sum, s) => sum + (Number(s.hoursWorked) || 0), 0);
    const hourlyRate = profile.hourlyRate || 25000;
    
    return {
      totalHours: totalHours,
      totalSalary: totalHours * hourlyRate,
      totalRevenue: completed.reduce((sum, s) => sum + (Number(s.revenue) || 0), 0),
      totalShifts: completed.length
    };
  }, [myShifts, profile.hourlyRate]);

  // Hủy ca làm
  const handleCancelShift = async (shiftId) => {
    if(confirm("Bạn có chắc chắn muốn hủy đăng ký ca làm này?")) {
      try {
        await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', 'shifts', shiftId));
      } catch(err) {
        console.error(err);
        alert("Có lỗi khi hủy ca.");
      }
    }
  };

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 md:p-6 rounded-xl shadow-sm border border-gray-100 flex items-center gap-3">
          <div className="p-3 bg-indigo-50 text-indigo-600 rounded-lg hidden sm:block"><Clock size={24} /></div>
          <div>
            <p className="text-xs md:text-sm font-medium text-gray-500">Giờ làm</p>
            <p className="text-xl md:text-2xl font-bold text-gray-900">{stats.totalHours} <span className="text-xs md:text-sm font-normal text-gray-500">h</span></p>
          </div>
        </div>
        <div className="bg-white p-4 md:p-6 rounded-xl shadow-sm border border-gray-100 flex items-center gap-3">
          <div className="p-3 bg-green-50 text-green-600 rounded-lg hidden sm:block"><BarChart3 size={24} /></div>
          <div>
            <p className="text-xs md:text-sm font-medium text-gray-500">Lương tạm tính</p>
            <p className="text-xl md:text-2xl font-bold text-green-600">{stats.totalSalary.toLocaleString('vi-VN')} <span className="text-xs md:text-sm font-normal text-gray-500">đ</span></p>
          </div>
        </div>
        <div className="bg-white p-4 md:p-6 rounded-xl shadow-sm border border-gray-100 flex items-center gap-3">
          <div className="p-3 bg-emerald-50 text-emerald-600 rounded-lg hidden sm:block"><BarChart3 size={24} /></div>
          <div>
            <p className="text-xs md:text-sm font-medium text-gray-500">Doanh thu</p>
            <p className="text-xl md:text-2xl font-bold text-gray-900">{stats.totalRevenue.toLocaleString('vi-VN')} <span className="text-xs md:text-sm font-normal text-gray-500">đ</span></p>
          </div>
        </div>
        <div className="bg-white p-4 md:p-6 rounded-xl shadow-sm border border-gray-100 flex items-center gap-3">
          <div className="p-3 bg-blue-50 text-blue-600 rounded-lg hidden sm:block"><CheckCircle size={24} /></div>
          <div>
            <p className="text-xs md:text-sm font-medium text-gray-500">Đã xong</p>
            <p className="text-xl md:text-2xl font-bold text-gray-900">{stats.totalShifts} <span className="text-xs md:text-sm font-normal text-gray-500">ca</span></p>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="flex border-b border-gray-200">
          <button 
            onClick={() => setActiveTab('schedule')}
            className={`px-6 py-4 text-sm font-medium transition-colors border-b-2 ${activeTab === 'schedule' ? 'border-blue-600 text-blue-600 bg-gray-50' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
          >
            <div className="flex items-center gap-2"><FileText size={18}/> Lịch làm việc & Kết quả</div>
          </button>
          <button 
            onClick={() => setActiveTab('register')}
            className={`px-6 py-4 text-sm font-medium transition-colors border-b-2 ${activeTab === 'register' ? 'border-blue-600 text-blue-600 bg-gray-50' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
          >
             <div className="flex items-center gap-2"><PlusCircle size={18}/> Đăng ký ca mới</div>
          </button>
        </div>

        <div className="p-6">
          {activeTab === 'schedule' && (
            <EmployeeScheduleList 
              shifts={myShifts} 
              onReport={(shift) => setReportingShift(shift)} 
              onCancel={handleCancelShift}
            />
          )}
          {activeTab === 'register' && (
            <EmployeeRegisterShift 
              user={user} 
              myShifts={myShifts}
              allShifts={shifts}
              onSuccess={() => setActiveTab('schedule')} 
            />
          )}
        </div>
      </div>

      {reportingShift && (
        <EmployeeReportModal 
          shift={reportingShift} 
          onClose={() => setReportingShift(null)} 
        />
      )}
    </div>
  );
}

function EmployeeRegisterShift({ user, myShifts, allShifts, onSuccess }) {
  const [date, setDate] = useState('');
  const [shiftType, setShiftType] = useState(1);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const today = new Date().toISOString().split('T')[0];

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    
    if (!date) {
      setError('Vui lòng chọn ngày làm việc');
      return;
    }

    const isDuplicate = myShifts.some(s => s.date === date && s.shiftType === shiftType);
    if (isDuplicate) {
      setError('Bạn đã đăng ký ca này vào ngày này rồi!');
      return;
    }

    // Kiểm tra giới hạn số lượng người đăng ký cùng một ca
    const MAX_CAPACITY = 4;
    const currentShiftCount = allShifts.filter(s => s.date === date && s.shiftType === shiftType).length;
    if (currentShiftCount >= MAX_CAPACITY) {
      setError(`Ca đã đầy không đăng ký được nữa (tối đa ${MAX_CAPACITY} người).`);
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

function EmployeeScheduleList({ shifts, onReport, onCancel }) {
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
                  {shift.status === 'registered' && (
                    <button 
                      onClick={() => onCancel(shift.id)}
                      className="text-red-600 bg-red-50 border border-red-200 hover:bg-red-100 font-medium rounded-lg text-xs px-3 py-1.5 focus:ring-2 focus:ring-red-200 mr-2"
                    >
                      Hủy ca
                    </button>
                  )}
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
  const [editingShift, setEditingShift] = useState(null);

  const userMap = useMemo(() => {
    return users.reduce((acc, u) => ({...acc, [u.uid]: u.name}), {});
  }, [users]);

  const sortedShifts = useMemo(() => {
    return [...shifts].sort((a, b) => new Date(b.date) - new Date(a.date));
  }, [shifts]);

  const registeredShifts = sortedShifts.filter(s => s.status === 'registered');

  // Tính năng xuất file CSV
  const handleExportCSV = () => {
    let csvContent = "data:text/csv;charset=utf-8,\uFEFF"; 
    csvContent += "Nhân viên,Email,Ngày,Ca làm,Trạng thái,Số giờ,Doanh thu,Lương\n";

    sortedShifts.forEach(shift => {
      const user = users.find(u => u.uid === shift.userId) || {};
      const name = user.name || "Ẩn danh";
      const email = user.email || "";
      const date = new Date(shift.date).toLocaleDateString('vi-VN');
      const shiftInfo = SHIFT_TYPES.find(s => s.id === shift.shiftType)?.name || "";
      const status = shift.status === 'completed' ? 'Hoàn thành' : (shift.status === 'assigned' ? 'Đã phân công' : 'Chờ phân công');
      const hours = shift.hoursWorked || 0;
      const revenue = shift.revenue || 0;
      const salary = hours * (user.hourlyRate || 25000);

      const row = `"${name}","${email}","${date}","${shiftInfo}","${status}",${hours},${revenue},${salary}`;
      csvContent += row + "\n";
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `BaoCao_CaLamViec_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleDeleteShift = async (id) => {
    if(confirm("Bạn có chắc muốn xóa ca làm này khỏi hệ thống vĩnh viễn?")) {
      await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', 'shifts', id));
    }
  };

  return (
    <div className="space-y-6">
      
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

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="flex flex-col sm:flex-row justify-between sm:items-center border-b border-gray-200 bg-gray-50 sm:pr-4">
          <div className="flex w-full sm:w-auto">
            <button 
              onClick={() => setActiveTab('assignments')}
              className={`flex-1 sm:flex-none px-6 py-4 text-sm font-medium transition-colors border-b-2 flex justify-center items-center gap-2 ${activeTab === 'assignments' ? 'border-blue-600 text-blue-600 bg-white' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
            >
              Danh sách ca
              {registeredShifts.length > 0 && (
                <span className="bg-red-500 text-white text-[10px] px-1.5 py-0.5 rounded-full">{registeredShifts.length}</span>
              )}
            </button>
            <button 
              onClick={() => setActiveTab('employees')}
              className={`flex-1 sm:flex-none px-6 py-4 text-sm font-medium transition-colors border-b-2 flex justify-center items-center gap-2 ${activeTab === 'employees' ? 'border-blue-600 text-blue-600 bg-white' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
            >
               <User size={18}/> Nhân sự
            </button>
          </div>
          
          <div className="p-3 sm:p-0 flex justify-end">
             <button 
                onClick={handleExportCSV}
                className="flex items-center gap-2 text-sm bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 shadow-sm transition-colors"
              >
                <FileText size={16} /> Xuất Excel (CSV)
              </button>
          </div>
        </div>

        <div className="p-0">
          {activeTab === 'assignments' && (
            <AdminShiftList 
              shifts={sortedShifts} 
              userMap={userMap} 
              onAssign={(shift) => setAssigningShift(shift)} 
              onEdit={(shift) => setEditingShift(shift)}
              onDelete={handleDeleteShift}
            />
          )}
          {activeTab === 'employees' && (
            <AdminEmployeeList users={users} shifts={shifts} />
          )}
        </div>
      </div>

      {/* Modals */}
      {assigningShift && (
        <AdminAssignModal 
          shift={assigningShift} 
          userName={userMap[assigningShift.userId]}
          onClose={() => setAssigningShift(null)} 
        />
      )}
      {editingShift && (
        <AdminEditShiftModal 
          shift={editingShift} 
          userName={userMap[editingShift.userId]}
          onClose={() => setEditingShift(null)} 
        />
      )}
    </div>
  );
}

function AdminShiftList({ shifts, userMap, onAssign, onEdit, onDelete }) {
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
                <td className="px-6 py-4 text-right whitespace-nowrap space-x-2">
                  {isRegistered && (
                    <button onClick={() => onAssign(shift)} className="text-white bg-blue-600 hover:bg-blue-700 font-medium rounded-lg text-xs px-3 py-1.5 shadow-sm">
                      Phân công
                    </button>
                  )}
                  {shift.status !== 'registered' && (
                     <button onClick={() => onAssign(shift)} className="text-gray-600 bg-white border border-gray-300 hover:bg-gray-50 font-medium rounded-lg text-xs px-2 py-1.5">
                       Sửa phòng
                     </button>
                  )}
                  {shift.status === 'completed' && (
                     <button onClick={() => onEdit(shift)} className="text-indigo-600 bg-indigo-50 border border-indigo-200 hover:bg-indigo-100 font-medium rounded-lg text-xs px-2 py-1.5">
                       Sửa KQ
                     </button>
                  )}
                  <button onClick={() => onDelete(shift.id)} className="text-red-500 hover:text-red-700 font-bold ml-1 px-2" title="Xóa ca này">
                     ✕
                  </button>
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
        status: shift.status === 'registered' ? 'assigned' : shift.status, 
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
          {shift.status === 'registered' ? 'Phân công công việc' : 'Sửa phân công phòng'}
        </h3>
        <div className="mb-6 text-sm text-gray-600 bg-gray-50 p-3 rounded-lg border border-gray-100">
          <p><span className="font-semibold">Nhân viên:</span> {userName}</p>
          <p><span className="font-semibold">Thời gian:</span> {new Date(shift.date).toLocaleDateString('vi-VN')} - Ca {shift.shiftType}</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Phòng làm việc</label>
            <input type="text" required value={room} onChange={(e) => setRoom(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" placeholder="VD: Phòng Sale 1, Tầng 2" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Thiết bị cung cấp</label>
            <input type="text" required value={equipment} onChange={(e) => setEquipment(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" placeholder="VD: Laptop Dell, Điện thoại IP" />
          </div>
          <div className="flex gap-3 pt-4">
            <button type="button" onClick={onClose} className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 font-medium">Hủy</button>
            <button type="submit" disabled={loading} className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium disabled:opacity-70">{loading ? 'Đang lưu...' : 'Lưu phân công'}</button>
          </div>
        </form>
      </div>
    </div>
  );
}

// Modal Admin sửa kết quả ca làm (nếu nhân viên nhập sai)
function AdminEditShiftModal({ shift, userName, onClose }) {
  const [hours, setHours] = useState(shift.hoursWorked || 0);
  const [revenue, setRevenue] = useState(shift.revenue || 0);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const docRef = doc(db, 'artifacts', appId, 'public', 'data', 'shifts', shift.id);
      await updateDoc(docRef, { hoursWorked: Number(hours), revenue: Number(revenue) });
      onClose();
    } catch (err) {
      console.error(err);
      alert("Lỗi khi sửa kết quả!");
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-gray-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-sm p-6">
        <h3 className="text-lg font-bold text-gray-900 mb-4">Sửa kết quả ca làm</h3>
        <p className="text-sm text-gray-600 mb-4 bg-gray-50 p-2 rounded border">Nhân viên: <b>{userName}</b></p>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium">Số giờ làm</label>
            <input type="number" step="0.5" value={hours} onChange={e=>setHours(e.target.value)} className="w-full px-3 py-2 border rounded-lg" required />
          </div>
          <div>
            <label className="block text-sm font-medium">Doanh thu (VNĐ)</label>
            <input type="number" value={revenue} onChange={e=>setRevenue(e.target.value)} className="w-full px-3 py-2 border rounded-lg" required />
          </div>
          <div className="flex gap-3 pt-4">
            <button type="button" onClick={onClose} className="flex-1 border rounded-lg py-2 font-medium">Hủy</button>
            <button type="submit" disabled={loading} className="flex-1 bg-indigo-600 text-white rounded-lg py-2 font-medium">Lưu lại</button>
          </div>
        </form>
      </div>
    </div>
  );
}

function AdminEmployeeList({ users, shifts }) {
  const employees = users.filter(u => u.role === 'employee');

  // Khóa / Mở khóa người dùng
  const toggleLock = async (user) => {
    const action = user.isLocked ? "Mở khóa" : "Khóa";
    if(confirm(`Bạn có chắc chắn muốn ${action} tài khoản của ${user.name}?`)) {
      await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'users', user.uid), {
        isLocked: !user.isLocked
      });
    }
  };

  // Cài đặt mức lương cơ bản
  const changeRate = async (user) => {
    const rate = prompt(`Nhập mức lương/giờ cho ${user.name} (VNĐ):`, user.hourlyRate || 25000);
    if(rate && !isNaN(rate)) {
      await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'users', user.uid), {
        hourlyRate: Number(rate)
      });
    }
  };

  return (
    <div className="overflow-x-auto p-4">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {employees.map(emp => {
          const empShifts = shifts.filter(s => s.userId === emp.uid && s.status === 'completed');
          const totalHours = empShifts.reduce((sum, s) => sum + (Number(s.hoursWorked) || 0), 0);
          const totalRevenue = empShifts.reduce((sum, s) => sum + (Number(s.revenue) || 0), 0);
          const currentRate = emp.hourlyRate || 25000;
          const totalSalary = totalHours * currentRate;

          return (
            <div key={emp.uid} className={`bg-white border ${emp.isLocked ? 'border-red-300 bg-red-50' : 'border-gray-200'} rounded-xl p-5 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden`}>
              {emp.isLocked && <div className="absolute top-0 right-0 bg-red-500 text-white text-[10px] font-bold px-2 py-1 rounded-bl-lg">ĐÃ KHÓA</div>}
              
              <div className="flex items-center gap-4 mb-4">
                <div className={`h-12 w-12 rounded-full flex items-center justify-center text-xl font-bold ${emp.isLocked ? 'bg-red-200 text-red-700' : 'bg-blue-100 text-blue-700'}`}>
                  {emp.name.charAt(0).toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="font-bold text-gray-900 text-lg truncate">{emp.name}</h4>
                  <p className="text-xs text-gray-500 truncate">{emp.email}</p>
                </div>
              </div>

              <div className="space-y-3 pt-3 border-t border-gray-100">
                <div className="flex justify-between items-center text-sm">
                  <span className="text-gray-500">Mức lương:</span>
                  <button onClick={()=>changeRate(emp)} className="font-medium text-blue-600 hover:text-blue-800 hover:underline flex items-center gap-1" title="Sửa lương">
                    {currentRate.toLocaleString('vi-VN')} đ/h ✎
                  </button>
                </div>
                <div className="flex justify-between items-center text-sm">
                  <span className="text-gray-500">Tổng lương chi trả:</span>
                  <span className="font-bold text-green-600">{totalSalary.toLocaleString('vi-VN')} đ</span>
                </div>
                <div className="flex justify-between items-center text-sm">
                  <span className="text-gray-500">Doanh thu đem lại:</span>
                  <span className="font-medium text-gray-900">{totalRevenue.toLocaleString('vi-VN')} đ</span>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-gray-100">
                 <button 
                   onClick={()=>toggleLock(emp)} 
                   className={`w-full text-xs font-medium py-2 rounded-lg border transition-colors ${emp.isLocked ? 'text-green-700 border-green-300 bg-green-100 hover:bg-green-200' : 'text-red-600 border-red-200 bg-white hover:bg-red-50'}`}
                 >
                   {emp.isLocked ? 'Mở khóa tài khoản' : 'Khóa tài khoản'}
                 </button>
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