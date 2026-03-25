import { Link } from 'react-router-dom';
import Navigation from '../components/Navigation';

const NotFound = () => (
  <div className="min-h-screen bg-gradient-to-b from-background to-cream">
    <Navigation />
    <div className="max-w-2xl mx-auto px-4 py-24 text-center">
      <h1 className="text-8xl font-bold text-dark mb-4">404</h1>
      <p className="text-h2 font-semibold mb-2">Page not found</p>
      <p className="text-gray-600 mb-8">
        The page you're looking for doesn't exist or has been moved.
      </p>
      <Link to="/" className="btn-primary px-8 py-3 inline-block">
        Back to Home
      </Link>
    </div>
  </div>
);

export default NotFound;
