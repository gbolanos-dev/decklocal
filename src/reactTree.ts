import { cloneElement, isValidElement, type ReactElement, type ReactNode } from "react";

export type TreeElement = ReactElement<Record<string, unknown>>;

/** Only visit already-rendered children; never execute components or mutate props. */
export function mapElements(tree: ReactNode, visit: (element: TreeElement) => TreeElement): ReactNode {
  if (Array.isArray(tree)) {
    const mapped = tree.map(child => mapElements(child, visit));
    return mapped.every((child, index) => child === tree[index]) ? tree : mapped;
  }
  if (!isValidElement<Record<string, unknown>>(tree)) return tree;
  const replacement = visit(tree);
  if (replacement !== tree) return replacement;
  const children = tree.props.children as ReactNode;
  const mapped = mapElements(children, visit);
  return mapped === children ? tree : cloneElement(tree, {}, mapped);
}

export function elementsIn(tree: ReactNode, predicate: (element: TreeElement) => boolean): TreeElement[] {
  const found: TreeElement[] = [];
  mapElements(tree, element => {
    if (predicate(element)) found.push(element);
    return element;
  });
  return found;
}
