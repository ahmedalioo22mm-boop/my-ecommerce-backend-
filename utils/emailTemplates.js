/** @format */

// A simple utility to format currency
const formatCurrency = (amount) => {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(amount);
};

export const getOrderConfirmationHtml = (order) => {
  const orderItemsHtml = order.orderItems
    .map(
      (item) => `
    <tr>
      <td>${item.title}</td>
      <td>${item.quantity}</td>
      <td>${formatCurrency(item.price)}</td>
      <td>${formatCurrency(item.price * item.quantity)}</td>
    </tr>
  `
    )
    .join("");

  return `
    <div style="font-family: Arial, sans-serif; line-height: 1.6;">
      <h1 style="color: #333;">Thank you for your order!</h1>
      <p>Hi ${order.user.name},</p>
      <p>We've received your order #${order.orderId} and are getting it ready.</p>
      
      <h2 style="color: #333;">Order Summary</h2>
      <table style="width: 100%; border-collapse: collapse;">
        <thead>
          <tr style="background-color: #f2f2f2;">
            <th style="padding: 8px; border: 1px solid #ddd; text-align: left;">Product</th>
            <th style="padding: 8px; border: 1px solid #ddd; text-align: left;">Quantity</th>
            <th style="padding: 8px; border: 1px solid #ddd; text-align: left;">Price</th>
            <th style="padding: 8px; border: 1px solid #ddd; text-align: left;">Total</th>
          </tr>
        </thead>
        <tbody>
          ${orderItemsHtml}
        </tbody>
      </table>
      
      <h3 style="color: #333; text-align: right;">Order Totals</h3>
      <p style="text-align: right;">Items Price: ${formatCurrency(
        order.itemsPrice
      )}</p>
      <p style="text-align: right;">Shipping: ${formatCurrency(
        order.shippingPrice
      )}</p>
      <p style="text-align: right;">Tax: ${formatCurrency(order.taxPrice)}</p>
      <p style="text-align: right; font-weight: bold; font-size: 1.2em;">Total: ${formatCurrency(
        order.totalPrice
      )}</p>

      <h3 style="color: #333;">Shipping Address</h3>
      <p>
        ${order.shippingAddress.street}, ${order.shippingAddress.city}, 
        ${order.shippingAddress.postalCode}, ${
    order.shippingAddress.country
  }
      </p>

      <p>We'll notify you again once your order has shipped.</p>
      <p>Thanks for shopping with us!</p>
    </div>
  `;
};

export const getOrderStatusUpdateHtml = (order) => {
  return `
    <div style="font-family: Arial, sans-serif; line-height: 1.6;">
      <h1 style="color: #333;">Your Order Status has been Updated</h1>
      <p>Hi ${order.user.name},</p>
      <p>The status of your order #${
        order.orderId
      } has been updated to: <strong>${order.orderStatus}</strong>.</p>
      
      <p>You can view your order details here: [Link to order page]</p>
      
      <p>Thanks for shopping with us!</p>
    </div>
  `;
};
