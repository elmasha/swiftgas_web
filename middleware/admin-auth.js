export default function ({ redirect, route }) {
  // Only run this on the client side
  if (process.client) {
    const token = localStorage.getItem('adminToken');

    // If there is no token, kick them back to the login page
    if (!token) {
      return redirect('/admin-login');
    }
  }
}