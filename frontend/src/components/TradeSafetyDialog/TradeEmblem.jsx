import styles from "./TradeSafetyDialog.module.css";

export default function TradeEmblem({ children }) {
  return <div className={styles.emblem} aria-hidden="true">{children}</div>;
}
