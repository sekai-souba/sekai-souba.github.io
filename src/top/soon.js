// Run once when the element comes near the screen.
export const soon=(place,run)=>new IntersectionObserver((list,o)=>{if(list.some(e=>e.isIntersecting)){o.disconnect();run()}},{rootMargin:'300px 0px'}).observe(place)
