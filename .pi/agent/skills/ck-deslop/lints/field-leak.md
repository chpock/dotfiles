# field-leak

Outside code works on a field of a type that otherwise manages its own state.
The tool must identify a field kept inside the type and a method of that type that works on its fields rather than just forwarding access.
Reading a copy of a field or just observing a plain value is not a leak, whether the caller reads it directly or through a function that returns it.
Look for callers that write the field, index it, call a method on the value it holds, or get direct access to its stored data to work on it elsewhere.
An outsider can be in the same file; conversely, the tool treats members of the type's `tangle` as insiders.

Follow each site in `notes` to the caller doing the work, even when access goes through a function that only returns or sets the field.
Read the other reported fields of the same type together.
What operation does the caller intend, and which rule would it have to reimplement if the representation changed?

- If callers index a queue's buffer and advance its head, give them one operation that removes and returns the next item without exposing the buffer or its position.
- If a caller only needs a result, return that value rather than giving it access to storage it can change; keep caller-specific policy outside the type.
- If the fields are a documented data format meant to travel together, identify who owns validation and behavior.
  Preserve the data contract rather than wrapping each field in a method.

A function that returns the same buffer still makes the caller manage the queue.
Exposing every field, moving the last method that manages the state elsewhere, or making the type depend back on its caller can silence the finding without hiding the representation.
