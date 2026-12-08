import { NodeId } from "./brand";
import { CanvasNode, Point } from "./canvas";

export type CanvasCommand =
  | { readonly kind: "ADD_NODE"; readonly node: CanvasNode }
  | { readonly kind: "DELETE_NODE"; readonly node: CanvasNode }
  | {
      readonly kind: "MOVE_NODE";
      readonly nodeId: NodeId;
      readonly from: Point;
      readonly to: Point;
    }
  | {
      readonly kind: "UPDATE_NODE";
      readonly nodeId: NodeId;
      readonly before: Partial<CanvasNode>;
      readonly after: Partial<CanvasNode>;
    };

export interface HistoryState<TCommand> {
  readonly past: readonly TCommand[];
  readonly future: readonly TCommand[];
  readonly maxDepth: number;
}
