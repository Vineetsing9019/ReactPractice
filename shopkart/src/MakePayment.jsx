import React ,{ useState, useEffect, useMemo}from 'react'
import { useNavigate } from 'react-router-dom';

export default function MakePayment() {
    const userId = localStorage.getItem("userId");
    const token = localStorage.getItem("token");
    const [cartList, setCartList] = useState(null);
    const navigate = useNavigate();
    
    useEffect(()=>{
          fetch(`${import.meta.env.VITE_API_URL}/users/${userId}/myCart`)
          .then(resp => resp.json())
          .then(data => {
              console.log(data._embedded.carts)
              setCartList(data._embedded.carts)
          })
          .catch(err => console.log("Error: "+err));        
    },[]);
  
    const [count, totalBill] = useMemo(()=>{
          let total=0, count=0;
          if(cartList){
              count = cartList.length;
              for(let cart of cartList){
                  total = total + cart.quantity * cart.product.price;
              }            
          }
          return [count, total];
    }, [cartList])
  
    const startPayment = async () => {
        if (!token) {
            alert("Please login first.");
            return;
        }

        // 1. Create order
        const res = await fetch(`${import.meta.env.VITE_API_URL}/create-order`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}`,
            },
            body: JSON.stringify({ amount: totalBill })
        });

        const data = await res.json();
        // console.log("received data from SB: ", data);
        if (!res.ok) {
            alert("Order creation failed: " + JSON.stringify(data));
            return;
        }

        // 2. Open Razorpay popup
        const options = {
            key: data.key,
            amount: data.amount,
            currency: "INR",
            name: "ShopKart",
            description: "Payment Test",
            order_id: data.orderId,

            handler: async function (response) {
                // 3. Verify payment using backend
                fetch(`${import.meta.env.VITE_API_URL}/verify`, {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        "Authorization": `Bearer ${token}`,
                    },
                    body: JSON.stringify(response)
                })
                .then((resp) => {
                    if (resp.ok) {
                        console.log(JSON.stringify(resp.data));
                        alert("Order Placed Successfully!");
                        navigate("/");
                    }
                    else {
                        alert("Payment Verification Failed!");
                    }
                    return resp.json();
                })
                .then((data) => console.log(data));
            },

            prefill: {
                name: "Test User",
                email: "test@example.com",
                contact: "9769094244",
            }
        };

        const rzp = new window.Razorpay(options);
        rzp.open();
    };


    return (
      <div className='row mt-2'>
          <div className='col-8'>
              <h4 style={{background:"yellow", color:"purple"}}
              className="mx-auto p-2">Cart Items</h4>
              {
                  cartList &&
                  cartList.map(cartObj => 
                      <div className="card  mt-2" key = {cartObj.id}>                
                          <div className='row'>
                              <div className='col-4'>
                                  <img src={cartObj.product.imagePath} height="160px" width="100%" />
                              </div>
                              <div className='col-8'>
                                  <div className="card-body">
                                      <h5 className="card-title">{cartObj.product.name}</h5>
                                      <p className="card-text">{cartObj.product.price}</p>
                                      <p>Quantity: {cartObj.quantity}</p>    
                                  </div>                        
                              </div>
                          </div>
                      </div>
                  )
              }
          </div>
          <div className='col-4'>
              <h4 className="mx-auto p-2" style={{background:"yellow", color:"purple"}}>Summary</h4>
              <h6>Count : {count}</h6>
              <h6>Bill Amount : {totalBill}</h6>
              <button className='btn btn-primary ms-2'
              onClick={()=> navigate("/my-cart")}>Back</button>
              <button className='btn btn-success ms-2' onClick={startPayment}>Pay Rs. {totalBill}</button>
          </div>
      </div>
    )
  }
