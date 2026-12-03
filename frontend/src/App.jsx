import EnquiryForm from './EnquiryForm.jsx';
import { BUSINESS_NAME } from './config.js';

export default function App() {
  return (
    <main className="page">
      <header>
        <h1>{BUSINESS_NAME}</h1>
        <p className="lead">Tell us what you need and we will get back to you shortly.</p>
      </header>
      <EnquiryForm />
    </main>
  );
}
