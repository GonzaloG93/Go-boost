// frontend/pages/MyOrders.jsx - VERSIÓN CORREGIDA CON MÉTODO DE PAGO
import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import CustomNavbar from '../components/CustomNavbar';
import axios from '../utils/axiosConfig';
import { toast, ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

const MyOrders = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState({});
  const [error, setError] = useState(null);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [paymentProof, setPaymentProof] = useState(null);
  const { user } = useAuth();
  const { socket } = useSocket();
  const navigate = useNavigate();

  // Fetch user orders
  useEffect(() => {
    fetchOrders();
  }, [user]);

  // Listen to socket events for real-time updates
  useEffect(() => {
    if (!socket) return;

    socket.on('order_paid', (data) => {
      console.log('🔔 Socket event: Order paid:', data);
      toast.success(`✅ Order #${data.orderNumber} paid successfully!`);
      updateOrderStatus(data.orderId, 'paid');
    });

    socket.on('order_updated', (data) => {
      console.log('🔔 Socket event: Order updated:', data);
      if (data.newStatus === 'paid' || data.newStatus === 'pending_verification') {
        updateOrderStatus(data.orderId, data.newStatus);
      }
    });

    return () => {
      socket.off('order_paid');
      socket.off('order_updated');
    };
  }, [socket]);

  // Fetch orders from API
  const fetchOrders = async () => {
    if (!user) {
      setLoading(false);
      return;
    }

    try {
      console.log('📦 Fetching user orders...');
      const response = await axios.get('/orders/my-orders');
      
      console.log('✅ Server response:', response.data);
      
      let ordersData = [];
      
      if (response.data && Array.isArray(response.data)) {
        ordersData = response.data;
      } else if (response.data && response.data.orders) {
        ordersData = response.data.orders;
      } else if (response.data && response.data.data) {
        ordersData = response.data.data;
      } else if (response.data && response.data.success) {
        ordersData = response.data.orders || response.data.data || [];
      }
      
      console.log(`✅ Found ${ordersData.length} orders`);
      setOrders(Array.isArray(ordersData) ? ordersData : []);
      setError(null);
    } catch (error) {
      console.error('❌ Error fetching orders:', error);
      setError('Error loading your orders. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Update order status locally
  const updateOrderStatus = (orderId, newStatus) => {
    setOrders(prevOrders => 
      prevOrders.map(order => 
        order._id === orderId ? { ...order, status: newStatus, paymentStatus: newStatus } : order
      )
    );
  };

  // Handle payment
  const handlePayment = (order) => {
    console.log('💳 Initiating payment for order:', order._id);
    
    if (order.status !== 'pending') {
      toast.warning(`This order is already ${order.status === 'paid' ? 'paid' : order.status}`);
      return;
    }

    navigate(`/checkout/${order._id}`);
  };

  // ✅ VIEW ORDER DETAILS - CORREGIDO
  const handleViewDetails = async (order) => {
    console.log('🔍 Fetching order details:', order._id);
    
    try {
      // Obtener detalles completos de la orden
      const orderResponse = await axios.get(`/orders/${order._id}`);
      const orderData = orderResponse.data.order || orderResponse.data.data || orderResponse.data;
      setSelectedOrder(orderData);

      // Obtener comprobante de pago si existe
      try {
        const proofResponse = await axios.get(`/payments/proof/${order._id}`);
        if (proofResponse.data.success && proofResponse.data.data.length > 0) {
          setPaymentProof(proofResponse.data.data[0]);
        } else {
          setPaymentProof(null);
        }
      } catch (proofError) {
        setPaymentProof(null);
      }

      setShowDetailModal(true);
    } catch (error) {
      console.error('Error fetching order details:', error);
      toast.error('Error loading order details');
    }
  };

  // ✅ FORMATEAR MÉTODO DE PAGO
  const formatPaymentMethod = (method) => {
    if (!method) return 'Not specified';
    
    const methodMap = {
      'paypal': 'PayPal',
      'binance': 'Binance Pay',
      'stripe': 'Stripe',
      'manual': 'Manual',
      'nowpayments': 'NOWPayments',
      'credit_card': 'Credit Card',
      'wallet': 'Wallet',
      'transfer': 'Bank Transfer',
      'cash': 'Cash'
    };
    
    return methodMap[method.toLowerCase()] || method;
  };

  // Format date
  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('en-US', {
        month: '2-digit',
        day: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch (error) {
      return 'Invalid date';
    }
  };

  const formatShortDate = (dateString) => {
    if (!dateString) return 'N/A';
    try {
      return new Date(dateString).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      });
    } catch {
      return 'Invalid date';
    }
  };

  const formatDateTime = (dateString) => {
    if (!dateString) return 'N/A';
    try {
      return new Date(dateString).toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return 'Invalid date';
    }
  };

  // Get status color and text
  const getStatusInfo = (status, paymentStatus) => {
    const combinedStatus = paymentStatus || status;
    
    switch (combinedStatus) {
      case 'pending':
        return { text: 'Pending Payment', color: 'bg-yellow-100 text-yellow-800', icon: '⏳' };
      case 'pending_verification':
        return { text: 'Verifying Payment', color: 'bg-orange-100 text-orange-800', icon: '🔍' };
      case 'paid':
        return { text: 'Payment Confirmed', color: 'bg-green-100 text-green-800', icon: '✅' };
      case 'in_progress':
        return { text: 'In Progress', color: 'bg-blue-100 text-blue-800', icon: '🔄' };
      case 'completed':
        return { text: 'Completed', color: 'bg-green-100 text-green-800', icon: '🎯' };
      case 'cancelled':
        return { text: 'Cancelled', color: 'bg-red-100 text-red-800', icon: '❌' };
      case 'failed':
        return { text: 'Payment Failed', color: 'bg-red-100 text-red-800', icon: '❌' };
      default:
        return { text: combinedStatus || 'Unknown', color: 'bg-gray-100 text-gray-800', icon: '❓' };
    }
  };

  // Loading state
  if (loading) {
    return (
      <>
        <CustomNavbar />
        <div className="min-h-screen bg-gray-50 flex items-center justify-center pt-20">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-gray-600">Loading your orders...</p>
          </div>
        </div>
      </>
    );
  }

  // Not logged in state
  if (!user) {
    return (
      <>
        <CustomNavbar />
        <div className="min-h-screen bg-gray-50 flex items-center justify-center pt-20">
          <div className="text-center max-w-md p-6">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">Sign In Required</h2>
            <p className="text-gray-600 mb-6">You must be logged in to view your orders.</p>
            <div className="space-y-3">
              <Link to="/login" className="block w-full bg-blue-600 hover:bg-blue-700 text-white py-3 px-6 rounded-lg font-semibold transition-all">
                Sign In
              </Link>
              <Link to="/register" className="block w-full bg-green-600 hover:bg-green-700 text-white py-3 px-6 rounded-lg font-semibold transition-all">
                Create Account
              </Link>
            </div>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <CustomNavbar />
      
      <div className="min-h-screen bg-gray-50 py-8 pt-20">
        <ToastContainer position="top-right" autoClose={5000} />
        
        <div className="container mx-auto px-4">
          {/* Header */}
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-gray-900 mt-6">My Orders</h1>
            <p className="text-gray-600 mt-2">
              Manage and track all your boosting orders
            </p>
          </div>

          {/* Error Message */}
          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
              <div className="flex items-center">
                <div className="text-red-600 mr-3">❌</div>
                <div>
                  <p className="text-red-800 font-medium">{error}</p>
                  <button onClick={fetchOrders} className="text-red-600 hover:text-red-800 text-sm underline mt-1">
                    Retry
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Orders List */}
          {orders.length === 0 ? (
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8 text-center">
              <div className="text-6xl mb-4">📦</div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">No orders yet</h3>
              <p className="text-gray-600 mb-6">
                Start hiring boosting services to see your orders here.
              </p>
              <Link to="/services" className="inline-block bg-blue-600 hover:bg-blue-700 text-white py-3 px-6 rounded-lg font-semibold transition-all">
                Explore Services
              </Link>
            </div>
          ) : (
            <div className="space-y-6">
              {orders.map((order) => {
                const statusInfo = getStatusInfo(order.status, order.paymentStatus);
                const isPending = order.status === 'pending' && order.paymentStatus !== 'paid' && order.paymentStatus !== 'pending_verification';
                
                return (
                  <div key={order._id} className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
                    <div className="p-6">
                      {/* Order Header */}
                      <div className="flex flex-col md:flex-row md:items-center justify-between mb-4">
                        <div>
                          <div className="flex items-center space-x-2 mb-2">
                            <span className="font-medium text-gray-900">Order #{order.orderNumber || order._id.slice(-6)}</span>
                            <span className={`px-2 py-1 rounded text-xs ${statusInfo.color}`}>
                              {statusInfo.icon} {statusInfo.text}
                            </span>
                          </div>
                          <p className="text-sm text-gray-500">
                            Created: {formatDate(order.createdAt)}
                          </p>
                          {/* ✅ MOSTRAR MÉTODO DE PAGO */}
                          {order.paymentMethod && order.paymentMethod !== 'none' && (
                            <p className="text-xs text-gray-500 mt-1">
                              Payment Method: <span className="font-medium">{formatPaymentMethod(order.paymentMethod)}</span>
                            </p>
                          )}
                        </div>
                        
                        <div className="mt-3 md:mt-0">
                          <span className="text-2xl font-bold text-gray-900">
                            ${order.totalPrice || order.totalAmount || '0.00'}
                          </span>
                        </div>
                      </div>

                      {/* Order Details */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                        <div>
                          <h4 className="font-medium text-gray-700 mb-1">Service</h4>
                          <p className="text-gray-900">
                            {order.service?.name || 'Service not specified'}
                          </p>
                          {order.service?.game && (
                            <p className="text-sm text-gray-600 mt-1">
                              Game: {order.service.game}
                            </p>
                          )}
                        </div>
                        
                        <div>
                          <h4 className="font-medium text-gray-700 mb-1">Game Details</h4>
                          {order.gameDetails ? (
                            <div className="text-sm">
                              <p className="text-gray-900">
                                Username: {order.gameDetails.gameUsername || order.gameDetails.username || 'N/A'}
                              </p>
                              {order.gameDetails.server && (
                                <p className="text-gray-600 mt-1">
                                  Server: {order.gameDetails.server}
                                </p>
                              )}
                            </div>
                          ) : (
                            <p className="text-gray-500 text-sm">Not specified</p>
                          )}
                        </div>
                      </div>

                      {/* Action Buttons */}
                      <div className="border-t pt-4">
                        <div className="flex flex-wrap gap-3">
                          <button
                            onClick={() => handleViewDetails(order)}
                            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors"
                          >
                            📋 View Full Details
                          </button>

                          {isPending && (
                            <button
                              onClick={() => handlePayment(order)}
                              disabled={processing[order._id]}
                              className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                              {processing[order._id] ? 'Processing...' : `Pay $${order.totalPrice || order.totalAmount || '0.00'}`}
                            </button>
                          )}

                          {(order.status === 'paid' || order.paymentStatus === 'paid') && (
                            <span className="px-4 py-2 bg-green-100 text-green-800 rounded-lg font-medium inline-flex items-center">
                              <span className="mr-2">✅</span> Payment Confirmed
                            </span>
                          )}

                          {order.paymentStatus === 'pending_verification' && (
                            <span className="px-4 py-2 bg-orange-100 text-orange-800 rounded-lg font-medium inline-flex items-center">
                              <span className="mr-2">🔍</span> Verifying Payment
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Help Section */}
          <div className="mt-8 bg-blue-50 border border-blue-200 rounded-lg p-6">
            <h3 className="text-lg font-semibold text-blue-900 mb-2">Need help with your orders?</h3>
            <p className="text-blue-800 mb-4">
              If you have any issues with payment or questions about your orders,
              our support team is ready to help.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link to="/support" className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors">
                Contact Support
              </Link>
              <Link to="/services" className="px-4 py-2 border border-blue-600 text-blue-600 hover:bg-blue-50 rounded-lg font-medium transition-colors">
                Hire Another Service
              </Link>
            </div>
          </div>

          {/* Stats */}
          <div className="mt-8 grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
              <div className="text-2xl font-bold text-gray-900">{orders.length}</div>
              <div className="text-gray-600">Total Orders</div>
            </div>
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
              <div className="text-2xl font-bold text-green-600">
                {orders.filter(o => o.status === 'completed' || o.paymentStatus === 'paid').length}
              </div>
              <div className="text-gray-600">Completed/Paid</div>
            </div>
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
              <div className="text-2xl font-bold text-orange-600">
                {orders.filter(o => o.paymentStatus === 'pending_verification').length}
              </div>
              <div className="text-gray-600">Verifying</div>
            </div>
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
              <div className="text-2xl font-bold text-yellow-600">
                {orders.filter(o => o.status === 'pending' && o.paymentStatus === 'pending').length}
              </div>
              <div className="text-gray-600">Pending Payment</div>
            </div>
          </div>
        </div>
      </div>

      {/* ✅ ORDER DETAIL MODAL - CORREGIDO */}
      {showDetailModal && selectedOrder && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-gray-900">Order Details</h2>
                <button onClick={() => setShowDetailModal(false)} className="text-gray-400 hover:text-gray-600 text-2xl">
                  ×
                </button>
              </div>

              {/* Order Header */}
              <div className="bg-gray-50 rounded-xl p-4 mb-6">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-gray-600">Order #{selectedOrder.orderNumber}</span>
                  <div className="flex gap-2">
                    {(() => {
                      const info = getStatusInfo(selectedOrder.status, selectedOrder.paymentStatus);
                      return (
                        <span className={`px-3 py-1 rounded-full text-xs font-medium ${info.color}`}>
                          {info.icon} {info.text}
                        </span>
                      );
                    })()}
                  </div>
                </div>
                <p className="text-sm text-gray-500">Created: {formatDateTime(selectedOrder.createdAt)}</p>
              </div>

              {/* Service Details */}
              <div className="mb-6">
                <h3 className="font-semibold text-gray-900 mb-3">Service Information</h3>
                <div className="bg-blue-50 rounded-xl p-4">
                  <p className="font-medium text-gray-900">{selectedOrder.service?.name || 'Premium Service'}</p>
                  <p className="text-sm text-gray-600">{selectedOrder.gameDetails?.game || selectedOrder.service?.game || 'Game'}</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <span className="bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded-full">
                      {selectedOrder.gameDetails?.serviceType || 'Service'}
                    </span>
                    {selectedOrder.gameDetails?.server && (
                      <span className="bg-purple-100 text-purple-800 text-xs px-2 py-1 rounded-full">
                        {selectedOrder.gameDetails.server}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Payment Information */}
              <div className="mb-6">
                <h3 className="font-semibold text-gray-900 mb-3">Payment Information</h3>
                <div className="bg-gray-50 rounded-xl p-4">
                  <div className="flex justify-between mb-2">
                    <span className="text-gray-600">Total Amount:</span>
                    <span className="font-bold text-green-600">${selectedOrder.totalPrice}</span>
                  </div>
                  <div className="flex justify-between mb-2">
                    <span className="text-gray-600">Payment Method:</span>
                    <span className="font-medium">{formatPaymentMethod(selectedOrder.paymentMethod)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Payment Status:</span>
                    {(() => {
                      const info = getStatusInfo(selectedOrder.status, selectedOrder.paymentStatus);
                      return (
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${info.color}`}>
                          {info.text}
                        </span>
                      );
                    })()}
                  </div>
                  {selectedOrder.paidAt && (
                    <p className="text-xs text-gray-500 mt-3">
                      Paid on: {formatDateTime(selectedOrder.paidAt)}
                    </p>
                  )}
                </div>
              </div>

              {/* Payment Proof (if exists) */}
              {paymentProof && (
                <div className="mb-6">
                  <h3 className="font-semibold text-gray-900 mb-3">Payment Receipt</h3>
                  <div className="bg-gray-50 rounded-xl p-4">
                    <img 
                      src={paymentProof.imageUrl} 
                      alt="Payment Proof" 
                      className="w-full rounded-lg cursor-pointer hover:opacity-90 transition-opacity border border-gray-200"
                      onClick={() => window.open(paymentProof.imageUrl, '_blank')}
                    />
                    {paymentProof.transactionHash && (
                      <p className="text-xs text-gray-500 mt-2 font-mono break-all">
                        TX: {paymentProof.transactionHash}
                      </p>
                    )}
                    <p className="text-xs text-gray-400 mt-2">
                      Uploaded: {formatDateTime(paymentProof.createdAt)}
                    </p>
                    <p className="text-xs mt-2">
                      Status: 
                      <span className={`ml-1 font-medium ${
                        paymentProof.status === 'approved' ? 'text-green-600' :
                        paymentProof.status === 'rejected' ? 'text-red-600' :
                        'text-yellow-600'
                      }`}>
                        {paymentProof.status === 'approved' ? '✅ Approved' :
                         paymentProof.status === 'rejected' ? '❌ Rejected' :
                         '⏳ Pending Review'}
                      </span>
                    </p>
                  </div>
                </div>
              )}

              {/* Timeline */}
              <div className="mb-6">
                <h3 className="font-semibold text-gray-900 mb-3">Timeline</h3>
                <div className="space-y-3">
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center text-blue-600">📝</div>
                    <div>
                      <p className="font-medium text-gray-900">Order Created</p>
                      <p className="text-sm text-gray-500">{formatDateTime(selectedOrder.createdAt)}</p>
                    </div>
                  </div>
                  
                  {selectedOrder.paymentStatus !== 'pending' && (
                    <div className="flex items-start gap-3">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                        selectedOrder.paymentStatus === 'pending_verification' 
                          ? 'bg-orange-100 text-orange-600' 
                          : 'bg-green-100 text-green-600'
                      }`}>
                        {selectedOrder.paymentStatus === 'pending_verification' ? '🔍' : '💰'}
                      </div>
                      <div>
                        <p className="font-medium text-gray-900">
                          Payment {selectedOrder.paymentStatus === 'pending_verification' ? 'Submitted for Verification' : 'Confirmed'}
                        </p>
                        <p className="text-sm text-gray-500">
                          Method: {formatPaymentMethod(selectedOrder.paymentMethod)}
                        </p>
                        {selectedOrder.paidAt && (
                          <p className="text-sm text-gray-500">{formatDateTime(selectedOrder.paidAt)}</p>
                        )}
                      </div>
                    </div>
                  )}

                  {selectedOrder.status === 'in_progress' && (
                    <div className="flex items-start gap-3">
                      <div className="w-8 h-8 bg-indigo-100 rounded-full flex items-center justify-center text-indigo-600">🔄</div>
                      <div>
                        <p className="font-medium text-gray-900">Order In Progress</p>
                      </div>
                    </div>
                  )}

                  {selectedOrder.status === 'completed' && (
                    <div className="flex items-start gap-3">
                      <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center text-green-600">✅</div>
                      <div>
                        <p className="font-medium text-gray-900">Order Completed</p>
                        {selectedOrder.completedAt && (
                          <p className="text-sm text-gray-500">{formatDateTime(selectedOrder.completedAt)}</p>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3">
                {selectedOrder.status === 'pending' && selectedOrder.paymentStatus === 'pending' && (
                  <button
                    onClick={() => {
                      setShowDetailModal(false);
                      navigate(`/checkout/${selectedOrder._id}`);
                    }}
                    className="flex-1 bg-green-600 hover:bg-green-700 text-white py-3 rounded-xl font-semibold transition-colors"
                  >
                    Pay Now
                  </button>
                )}
                <button
                  onClick={() => setShowDetailModal(false)}
                  className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-700 py-3 rounded-xl font-semibold transition-colors"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default MyOrders;