# MeshCut

![Engine](https://img.shields.io/badge/JavaScript-Browser-126459) · [Run from a terminal](#run-from-a-terminal) · [Animated walkthrough](#local-walkthrough)

Find the maximum throughput of a directed network, replay each routing decision and identify the links that constrain the result.

![MeshCut showing 18 units routed over three paths with the three saturated minimum-cut links highlighted in red.](./preview.png)

**[Download app ZIP](https://github.com/bini804/MeshCut/archive/refs/heads/main.zip)** · [Full-size preview](./preview.png) · [Tests](./test.cjs)

Extract the ZIP and open `index.html` in a modern browser. The sample runs immediately offline. Choose **Export JSON** to save the results.

## Try it

1. Open the sample. Links A → C, A → D and B → D have capacities 8, 3 and 7. Every route crosses this cut, limiting throughput to 18.
2. Press **Back** to see 11 units routed. Press **Next** to send the remaining 7 through B → D.
3. Change `A C 8` to `A C 9` and choose **Compute max flow**. The maximum rises to 19. Raising it again cannot help the 9-unit C → T link.

## How the solver works

Enter one source ID, destination ID and integer capacity per line, separated by whitespace. Capacities range from 1 to 999. IDs are case sensitive. Use up to 12 nodes and 40 links. Merge duplicate directed links first. Opposite directions are independent.

Edmonds–Karp uses breadth-first search to find a shortest augmenting path. Reverse arcs let the next search undo an earlier choice. When no path remains, the nodes still reachable from the source define one side of a minimum cut. Adding the original capacities across that boundary verifies the maximum.

The solver takes O(V E²) time. Each replay frame stores a flow vector and its augmenting path. The top cards summarize the completed run while the graph and table follow the selected step. More complicated graphs can have overlapping labels. Check the table for exact quantities. These are capacities in a static model, without packet loss or latency.

## Test and extend

Run `node --test test.cjs` in this folder with Node.js 20 or newer. No packages are required. The eight tests exercise [engine.js](./engine.js) independently of the interface. See [app.js](./app.js) for rendering and interaction and [style.css](./style.css) for the responsive layout.

## Local walkthrough

![Animated walkthrough of MeshCut showing cut bottlenecks with synthetic data](./tour.gif)

[Open the second screenshot](./example.png)

### Run from a terminal

Use Git and Python 3.10 or newer. Python serves the static files on your computer. The calculations run in your browser. On Windows you can replace `python` with `py`.

```sh
git clone https://github.com/bini804/MeshCut.git
cd MeshCut
python -m http.server 8180 --bind 127.0.0.1
```

Visit [localhost on port 8180](http://127.0.0.1:8180/). Stop the server with Ctrl+C. With Node.js 20 or newer, run the tests from the same folder.

```sh
node --test test.cjs
```

### Architecture

```mermaid
flowchart LR
    A["Capacity graph"] --> B["Flow augmentation"]
    B --> C["Cut bottlenecks"]
```

