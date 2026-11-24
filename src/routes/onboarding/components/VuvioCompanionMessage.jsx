import { AnimatePresence, motion } from 'framer-motion';
import BrandMark from '../../../components/BrandMark.jsx';

export default function VuvioCompanionMessage({ message, sub, msgKey }) {
  if (!message) return null;
  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={msgKey}
        className="ob-companion"
        initial={{ opacity: 0, x: -16 }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, x: -8 }}
        transition={{ duration: 0.26, ease: 'easeOut' }}
        aria-live="polite"
      >
        <span className="ob-companion__mark" aria-hidden="true">
          <BrandMark size={20} />
        </span>
        <div className="ob-companion__text">
          <span className="ob-companion__main">{message}</span>
          {sub && <span className="ob-companion__sub">{sub}</span>}
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
