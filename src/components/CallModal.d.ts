import type { ReactElement } from "react";

export type CallModalProps = {
  isOpen: boolean;
  onClose: () => void;
  roomId?: string;
};

export declare function CallModal(props: CallModalProps): ReactElement | null;
export default CallModal;
