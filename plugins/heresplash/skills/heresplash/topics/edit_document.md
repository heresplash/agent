# edit_document
A JSON Patch array, e.g. [{"op":"replace","path":"/scenes/0/timeline/rows/0/name","value":"Sky"}]. Paths come from get_state ("path" of each layer) and read_document. "-" appends to an array. Patches never contain the "‹N numbers…›" summaries that read_document shows.
