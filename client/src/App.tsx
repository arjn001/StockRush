import { RouterProvider } from 'react-router-dom';
import router from './router';

function App() {
  return (
    <div className="min-h-screen bg-gray-950 text-gray-100">
      <RouterProvider router={router} />
    </div>
  );
}

export default App;

// function App() {
//   return (
//     <div className="min-h-screen bg-gray-950 text-gray-100 flex items-center justify-center">
//       <div className="text-center">
//         <h1 className="text-4xl font-bold mb-2">
//           Stock<span className="text-green-500">Rush</span>
//         </h1>
//         <p className="text-gray-400">
//           Real-time trading simulator
//         </p>
//       </div>
//     </div>
//   )
// }

// export default App
