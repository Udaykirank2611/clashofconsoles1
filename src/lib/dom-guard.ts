// Browser auto-translate (Chrome/Edge) and some extensions move or wrap React's
// text nodes. React then calls removeChild/insertBefore on a node that is no
// longer where it left it, throwing NotFoundError and blanking the page.
// This guard makes those calls no-ops when the node has been moved elsewhere.
// See https://github.com/facebook/react/issues/11538
if (typeof window !== "undefined" && typeof Node === "function" && Node.prototype) {
  const proto = Node.prototype as Node & { __cocDomGuard?: boolean };
  if (!proto.__cocDomGuard) {
    proto.__cocDomGuard = true;

    const originalRemoveChild = proto.removeChild;
    proto.removeChild = function <T extends Node>(this: Node, child: T): T {
      if (child.parentNode !== this) {
        if (import.meta.env.DEV) console.warn("[dom-guard] removeChild on moved node", child, this);
        if (child.parentNode) child.parentNode.removeChild(child);
        return child;
      }
      return originalRemoveChild.call(this, child) as T;
    };

    const originalInsertBefore = proto.insertBefore;
    proto.insertBefore = function <T extends Node>(this: Node, newNode: T, referenceNode: Node | null): T {
      if (referenceNode && referenceNode.parentNode !== this) {
        if (import.meta.env.DEV) console.warn("[dom-guard] insertBefore with moved reference", referenceNode, this);
        return originalInsertBefore.call(this, newNode, null) as T;
      }
      return originalInsertBefore.call(this, newNode, referenceNode) as T;
    };
  }
}

export {};
