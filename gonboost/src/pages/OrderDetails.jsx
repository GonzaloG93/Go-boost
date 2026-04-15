// frontend/pages/OrderDetails.jsx - VERSIÓN CORREGIDA CON BINANCE PAY Y COMPROBANTE
import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import axios from '../utils/axiosConfig';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import CustomNavbar from '../components/CustomNavbar';
import { toast, ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

// Loading Component
const LoadingSpinner = () => (
  <div className="min-h-screen bg-gray-50 flex items-center justify-center pt-20">
    <div className="text-center">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
      <p className="text-gray-600">Loading order details...</p>
    </div>
  </div>
);

// Error Component
const ErrorDisplay = ({ error, onRetry }) => (
  <div className="min-h-screen bg-gray-50 flex items-center justify-center pt-20">
    <div className="text-center max-w-md mx-auto p-6 bg-white rounded-lg shadow-md">
      <div className="text-6xl mb-4">❌</div>
      <h2 className="text-2xl font-bold text-gray-900 mb-4">Error</h2>
      <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4">
        <p className="text-red-700 mb-2">{error}</p>
      </div>
      <div className="space-y-3">
        {onRetry && (
          <button
            onClick={onRetry}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg font-semibold transition-all"
          >
            Retry
          </button>
        )}
        <button
          onClick={() => window.history.back()}
          className="w-full bg-gray-600 hover:bg-gray-700 text-white px-6 py-3 rounded-lg font-semibold transition-all"
        >
          Go Back
        </button>
      </div>
    </div>
  </div>
);

const OrderDetails = () => {
  const { orderId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { socket } = useSocket();
  
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [sendingMessage, setSendingMessage] = useState(false);
  
  // ✅ Estados para comprobante de pago
  const [paymentProof, setPaymentProof] = useState(null);
  const [showProofModal, setShowProofModal] = useState(false);

  useEffect(() => {
    fetchOrderDetails();
    fetchPaymentProof();
    
    if (socket) {
      socket.emit('join_order', { orderId });
      
      socket.on('order_updated', (data) => {
        if (data.orderId === orderId) {
          console.log('🔄 Order updated via socket:', data);
          setOrder(prev => prev ? { ...prev, ...data.updates } : null);
          toast.info('Order updated');
        }
      });
      
      socket.on('order_paid', (data) => {
        if (data.orderId === orderId) {
          console.log('💳 Order paid via socket:', data);
          setOrder(prev => prev ? { 
            ...prev, 
            status: 'paid', 
            paymentStatus: 'paid',
            paidAt: data.paidAt || new Date().toISOString()
          } : null);
          toast.success('✅ Payment confirmed!');
        }
      });
      
      socket.on('new_order_message', (data) => {
        if (data.orderId === orderId) {
          console.log('💬 New message via socket:', data);
          setMessages(prev => [...prev, {
            sender: data.sender,
            message: data.message,
            timestamp: data.timestamp,
            type: 'text'
          }]);
        }
      });
    }
    
    return () => {
      if (socket) {
        socket.emit('leave_order', { orderId });
        socket.off('order_updated');
        socket.off('order_paid');
        socket.off('new_order_message');
      }
    };
  }, [orderId, socket]);

  const fetchOrderDetails = async () => {
    try {
      setLoading(true);
      setError(null);
      
      console.log('🔍 Fetching order details:', orderId);
      const response = await axios.get(`/orders/${orderId}`);
      
      console.log('📦 Server response:', response.data);
      
      if (response.data.success) {
        const orderData = response.data.order || response.data.data;
        setOrder(orderData);
        
        if (orderData.messages) {
          setMessages(orderData.messages);
        } else if (orderData.metadata?.messages) {
          setMessages(orderData.metadata.messages);
        }
        
        console.log('✅ Order loaded successfully:', orderData._id);
      } else {
        throw new Error(response.data.message || 'Error loading order');
      }
    } catch (error) {
      console.error('❌ Error loading order details:', error);
      const errorMsg = error.response?.data?.message || error.message;
      setError(errorMsg);
      toast.error(`Error: ${errorMsg}`);
    } finally {
      setLoading(false);
    }
  };

  // ✅ OBTENER COMPROBANTE DE PAGO
  const fetchPaymentProof = async () => {
    try {
      const response = await axios.get(`/payments/proof/${orderId}`);
      if (response.data.success && response.data.data.length > 0) {
        setPaymentProof(response.data.data[0]);
        console.log('✅ Payment proof loaded');
      }
    } catch (error) {
      console.log('No payment proof found');
    }
  };

  const handleSendMessage = async () => {
    if (!newMessage.trim() || sendingMessage) return;
    
    setSendingMessage(true);
    try {
      const response = await axios.post(`/orders/${orderId}/message`, {
        message: newMessage
      });
      
      if (response.data.success) {
        const newMsg = {
          sender: {
            _id: user._id,
            username: user.username,
            role: user.role
          },
          message: newMessage,
          timestamp: new Date().toISOString(),
          type: 'text'
        };
        
        setMessages(prev => [...prev, newMsg]);
        setNewMessage('');
        toast.success('Message sent');
        
        if (socket) {
          socket.emit('send_order_message', {
            orderId,
            message: newMessage,
            sender: {
              _id: user._id,
              username: user.username,
              role: user.role
            }
          });
        }
      }
    } catch (error) {
      console.error('❌ Error sending message:', error);
      toast.error('Error sending message');
    } finally {
      setSendingMessage(false);
    }
  };

  const handlePayment = () => {
    navigate(`/checkout/${orderId}`);
  };

  const handleContactSupport = () => {
    navigate('/support', { 
      state: { 
        orderId: orderId,
        orderNumber: order?.orderNumber 
      } 
    });
  };

  // ✅ FORMATEAR MÉTODO DE PAGO - CORREGIDO PARA BINANCE
  const getPaymentMethodText = (method) => {
    if (!method) return 'Not specified';
    
    const methods = {
      'paypal': 'PayPal',
      'binance': 'Binance Pay',
      'nowpayments': 'Cryptocurrency',
      'wallet': 'Internal Wallet',
      'transfer': 'Bank Transfer',
      'cash': 'Cash',
      'stripe': 'Credit Card',
      'manual': 'Manual Payment'
    };
    return methods[method.toLowerCase()] || method;
  };

  const getStatusColor = (status) => {
    const colors = {
      'paid': 'bg-green-100 text-green-800',
      'pending': 'bg-yellow-100 text-yellow-800',
      'pending_verification': 'bg-orange-100 text-orange-800',
      'cancelled': 'bg-red-100 text-red-800',
      'in_progress': 'bg-blue-100 text-blue-800',
      'completed': 'bg-purple-100 text-purple-800',
      'awaiting_payment_confirmation': 'bg-orange-100 text-orange-800'
    };
    return colors[status] || 'bg-gray-100 text-gray-800';
  };

  const getStatusText = (status) => {
    const texts = {
      'paid': '✅ Paid',
      'pending': '⏳ Pending',
      'pending_verification': '🔍 Verifying Payment',
      'cancelled': '❌ Cancelled',
      'in_progress': '🔄 In Progress',
      'completed': '🎯 Completed',
      'awaiting_payment_confirmation': '⏰ Awaiting Confirmation'
    };
    return texts[status] || status;
  };

  const getPaymentStatusText = (status) => {
    const texts = {
      'pending': '⏳ Pending',
      'pending_verification': '🔍 Verifying',
      'paid': '✅ Paid',
      'completed': '💰 Confirmed',
      'failed': '❌ Failed',
      'refunded': '↩️ Refunded'
    };
    return texts[status] || status;
  };

  const getPaymentStatusColor = (status) => {
    const colors = {
      'pending': 'bg-yellow-100 text-yellow-800',
      'pending_verification': 'bg-orange-100 text-orange-800',
      'paid': 'bg-green-100 text-green-800',
      'completed': 'bg-green-100 text-green-800',
      'failed': 'bg-red-100 text-red-800',
      'refunded': 'bg-purple-100 text-purple-800'
    };
    return colors[status] || 'bg-gray-100 text-gray-800';
  };

  const formatDate = (dateString) => {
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

  if (loading) return <><CustomNavbar /><LoadingSpinner /></>;
  if (error) return <><CustomNavbar /><ErrorDisplay error={error} onRetry={fetchOrderDetails} /></>;
  if (!order) return <><CustomNavbar /><ErrorDisplay error="Order not found" onRetry={fetchOrderDetails} /></>;

  return (
    <>
      <CustomNavbar />
      <ToastContainer position="top-right" autoClose={5000} />
      
      <div className="min-h-screen bg-gray-50 py-8 pt-24">
        <div className="container mx-auto px-4 max-w-4xl">
          {/* Header */}
          <div className="mb-6">
            <button
              onClick={() => navigate('/my-orders')}
              className="text-blue-600 hover:text-blue-800 flex items-center mb-4 transition-colors"
            >
              ← Back to My Orders
            </button>
            <div className="flex justify-between items-center flex-wrap gap-3">
              <h1 className="text-3xl font-bold text-gray-900">
                Order #{order.orderNumber || order._id.slice(-6)}
              </h1>
              <div className="flex gap-2">
                <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(order.status)}`}>
                  {getStatusText(order.status)}
                </span>
                <span className={`px-3 py-1 rounded-full text-sm font-medium ${getPaymentStatusColor(order.paymentStatus)}`}>
                  {getPaymentStatusText(order.paymentStatus)}
                </span>
              </div>
            </div>
          </div>

          {/* Main Content Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left Column - Order Details */}
            <div className="lg:col-span-2 space-y-6">
              {/* Service Details Card */}
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <h2 className="text-xl font-semibold mb-4">Service Details</h2>
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Service:</span>
                    <span className="font-medium">{order.service?.name || 'Not specified'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Game:</span>
                    <span>{order.service?.game || order.gameDetails?.game || 'Not specified'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Service Type:</span>
                    <span>{order.service?.serviceType || order.gameDetails?.serviceType || 'Not specified'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Price:</span>
                    <span className="text-xl font-bold text-green-600">
                      ${order.totalPrice || order.totalAmount || '0.00'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Payment Method:</span>
                    <span className="font-medium">{getPaymentMethodText(order.paymentMethod)}</span>
                  </div>
                </div>
              </div>

              {/* Game Details Card */}
              {order.gameDetails && (
                <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                  <h2 className="text-xl font-semibold mb-4">Game Details</h2>
                  <div className="grid grid-cols-2 gap-3">
                    {order.gameDetails.currentRank && (
                      <>
                        <span className="text-gray-600">Current Rank:</span>
                        <span className="font-medium">{order.gameDetails.currentRank}</span>
                      </>
                    )}
                    {order.gameDetails.desiredRank && (
                      <>
                        <span className="text-gray-600">Desired Rank:</span>
                        <span className="font-medium">{order.gameDetails.desiredRank}</span>
                      </>
                    )}
                    {order.gameDetails.server && (
                      <>
                        <span className="text-gray-600">Server:</span>
                        <span>{order.gameDetails.server}</span>
                      </>
                    )}
                    {order.gameDetails.gameUsername && (
                      <>
                        <span className="text-gray-600">Game Username:</span>
                        <code className="bg-gray-100 px-2 py-1 rounded text-sm">{order.gameDetails.gameUsername}</code>
                      </>
                    )}
                    {order.gameDetails.username && !order.gameDetails.gameUsername && (
                      <>
                        <span className="text-gray-600">Username:</span>
                        <code className="bg-gray-100 px-2 py-1 rounded text-sm">{order.gameDetails.username}</code>
                      </>
                    )}
                    {order.gameDetails.region && (
                      <>
                        <span className="text-gray-600">Region:</span>
                        <span>{order.gameDetails.region}</span>
                      </>
                    )}
                    {order.gameDetails.currentLevel && (
                      <>
                        <span className="text-gray-600">Current Level:</span>
                        <span className="font-medium">{order.gameDetails.currentLevel}</span>
                      </>
                    )}
                    {order.gameDetails.desiredLevel && (
                      <>
                        <span className="text-gray-600">Desired Level:</span>
                        <span className="font-medium">{order.gameDetails.desiredLevel}</span>
                      </>
                    )}
                    {order.gameDetails.quantity && (
                      <>
                        <span className="text-gray-600">Quantity:</span>
                        <span className="font-medium">{order.gameDetails.quantity}</span>
                      </>
                    )}
                  </div>
                </div>
              )}

              {/* ✅ COMPROBANTE DE PAGO - SI EXISTE */}
              {paymentProof && (
                <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                  <h2 className="text-xl font-semibold mb-4 flex items-center">
                    <span className="mr-2">📸</span>
                    Payment Receipt
                  </h2>
                  
                  <div className="bg-gray-50 rounded-lg p-4">
                    <img 
                      src={paymentProof.imageUrl} 
                      alt="Payment Proof" 
                      className="w-full rounded-lg cursor-pointer hover:opacity-90 transition-opacity border border-gray-200"
                      onClick={() => setShowProofModal(true)}
                    />
                    
                    {paymentProof.transactionHash && (
                      <div className="mt-3">
                        <p className="text-xs text-gray-500 font-medium">Transaction Hash:</p>
                        <code className="block bg-gray-100 p-2 rounded text-xs mt-1 break-all">
                          {paymentProof.transactionHash}
                        </code>
                      </div>
                    )}
                    
                    {paymentProof.description && (
                      <div className="mt-3">
                        <p className="text-xs text-gray-500 font-medium">Notes:</p>
                        <p className="text-sm text-gray-700 mt-1">{paymentProof.description}</p>
                      </div>
                    )}
                    
                    <div className="mt-3 flex justify-between items-center">
                      <p className="text-xs text-gray-500">
                        Uploaded: {formatDate(paymentProof.createdAt)}
                      </p>
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                        paymentProof.status === 'approved' ? 'bg-green-100 text-green-800' :
                        paymentProof.status === 'rejected' ? 'bg-red-100 text-red-800' :
                        'bg-yellow-100 text-yellow-800'
                      }`}>
                        {paymentProof.status === 'approved' ? '✅ Approved' :
                         paymentProof.status === 'rejected' ? '❌ Rejected' :
                         '⏳ Pending Review'}
                      </span>
                    </div>
                    
                    {paymentProof.reviewNotes && (
                      <div className="mt-3 p-3 bg-blue-50 rounded-lg border border-blue-200">
                        <p className="text-xs font-medium text-blue-800">Review Notes:</p>
                        <p className="text-sm text-blue-700">{paymentProof.reviewNotes}</p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Messages Section */}
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <h2 className="text-xl font-semibold mb-4">
                  Messages {messages.length > 0 && `(${messages.length})`}
                </h2>
                
                {messages.length > 0 ? (
                  <div className="space-y-4 max-h-64 overflow-y-auto p-2">
                    {messages.map((msg, index) => (
                      <div key={index} className={`rounded-lg p-3 ${msg.sender?._id === user?._id ? 'bg-blue-50 ml-8' : 'bg-gray-50 mr-8'}`}>
                        <div className="flex justify-between text-sm text-gray-500 mb-1">
                          <span className="font-medium">
                            {msg.sender?._id === user?._id ? 'You' : msg.sender?.username || 'System'}
                          </span>
                          <span>{new Date(msg.timestamp || msg.createdAt).toLocaleString()}</span>
                        </div>
                        <p className="text-gray-900">{msg.message || msg.content}</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-500 text-center py-4">No messages yet</p>
                )}
                
                <div className="mt-4 flex space-x-2">
                  <input
                    type="text"
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                    placeholder="Type a message for support..."
                    className="flex-1 border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    disabled={sendingMessage}
                  />
                  <button
                    onClick={handleSendMessage}
                    disabled={!newMessage.trim() || sendingMessage}
                    className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white px-4 py-2 rounded-lg font-medium transition-colors"
                  >
                    {sendingMessage ? 'Sending...' : 'Send'}
                  </button>
                </div>
              </div>
            </div>

            {/* Right Column - Actions & Info */}
            <div className="space-y-6">
              {/* Action Buttons Card */}
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <h2 className="text-xl font-semibold mb-4">Actions</h2>
                <div className="space-y-3">
                  {/* Pay Button - Only for pending orders */}
                  {order.status === 'pending' && order.paymentStatus === 'pending' && (
                    <button
                      onClick={handlePayment}
                      className="w-full bg-green-600 hover:bg-green-700 text-white py-3 px-4 rounded-lg font-semibold transition-all flex items-center justify-center"
                    >
                      💳 Pay ${order.totalPrice || order.totalAmount || '0.00'}
                    </button>
                  )}

                  {/* Payment Pending Verification Message */}
                  {order.paymentStatus === 'pending_verification' && (
                    <div className="w-full bg-orange-50 border border-orange-200 text-orange-800 py-3 px-4 rounded-lg text-center">
                      <p className="font-semibold">🔍 Payment Under Review</p>
                      <p className="text-sm mt-1">Our team is verifying your payment. This usually takes 1-12 hours.</p>
                    </div>
                  )}

                  {/* Contact Support Button */}
                  <button
                    onClick={handleContactSupport}
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white py-3 px-4 rounded-lg font-semibold transition-all text-center"
                  >
                    📞 Contact Support
                  </button>
                </div>
              </div>

              {/* Order Timeline Card */}
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <h2 className="text-xl font-semibold mb-4">Timeline</h2>
                <div className="space-y-4">
                  {/* Order Created */}
                  <div className="flex items-center">
                    <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center mr-3">
                      <span className="text-blue-600">📝</span>
                    </div>
                    <div>
                      <p className="font-medium">Order Created</p>
                      <p className="text-sm text-gray-500">
                        {formatDate(order.createdAt)}
                      </p>
                    </div>
                  </div>

                  {/* Payment Submitted (pending_verification) */}
                  {order.paymentStatus === 'pending_verification' && (
                    <div className="flex items-center">
                      <div className="w-8 h-8 bg-orange-100 rounded-full flex items-center justify-center mr-3">
                        <span className="text-orange-600">🔍</span>
                      </div>
                      <div>
                        <p className="font-medium">Payment Submitted for Verification</p>
                        <p className="text-sm text-gray-500">
                          Method: {getPaymentMethodText(order.paymentMethod)}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Payment Confirmed */}
                  {order.paidAt && (
                    <div className="flex items-center">
                      <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center mr-3">
                        <span className="text-green-600">💰</span>
                      </div>
                      <div>
                        <p className="font-medium">Payment Confirmed</p>
                        <p className="text-sm text-gray-500">
                          {formatDate(order.paidAt)}
                        </p>
                        {order.paymentMethod && (
                          <p className="text-xs text-gray-500 mt-1">
                            Method: {getPaymentMethodText(order.paymentMethod)}
                          </p>
                        )}
                      </div>
                    </div>
                  )}

                  {/* In Progress */}
                  {order.status === 'in_progress' && order.startedAt && (
                    <div className="flex items-center">
                      <div className="w-8 h-8 bg-indigo-100 rounded-full flex items-center justify-center mr-3">
                        <span className="text-indigo-600">🔄</span>
                      </div>
                      <div>
                        <p className="font-medium">Order In Progress</p>
                        <p className="text-sm text-gray-500">
                          {formatDate(order.startedAt)}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Completed */}
                  {order.completedAt && (
                    <div className="flex items-center">
                      <div className="w-8 h-8 bg-purple-100 rounded-full flex items-center justify-center mr-3">
                        <span className="text-purple-600">✅</span>
                      </div>
                      <div>
                        <p className="font-medium">Completed</p>
                        <p className="text-sm text-gray-500">
                          {formatDate(order.completedAt)}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Order Information Card */}
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <h2 className="text-xl font-semibold mb-4">Order Information</h2>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Order ID:</span>
                    <code className="bg-gray-100 px-2 py-1 rounded text-xs">
                      {order._id.slice(-8)}
                    </code>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Created:</span>
                    <span>{formatShortDate(order.createdAt)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Status:</span>
                    <span className="capitalize">{order.status}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Payment Status:</span>
                    <span className={`px-2 py-0.5 rounded-full text-xs ${getPaymentStatusColor(order.paymentStatus)}`}>
                      {getPaymentStatusText(order.paymentStatus)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Payment Method:</span>
                    <span className="font-medium">{getPaymentMethodText(order.paymentMethod)}</span>
                  </div>
                  {order.adminAssignedTo && (
                    <div className="flex justify-between">
                      <span className="text-gray-600">Admin Assigned:</span>
                      <span className="text-blue-600">✓ Assigned</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ✅ MODAL PARA VER COMPROBANTE EN GRANDE */}
      {showProofModal && paymentProof && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4"
          onClick={() => setShowProofModal(false)}
        >
          <div className="max-w-4xl max-h-full relative" onClick={(e) => e.stopPropagation()}>
            <img 
              src={paymentProof.imageUrl} 
              alt="Payment Proof" 
              className="max-w-full max-h-[90vh] rounded-lg"
            />
            <button
              onClick={() => setShowProofModal(false)}
              className="absolute -top-10 right-0 text-white text-2xl hover:text-gray-300"
            >
              ✕ Close
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export default OrderDetails;