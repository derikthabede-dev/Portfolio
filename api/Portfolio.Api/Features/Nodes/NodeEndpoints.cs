using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;
using Portfolio.Api.Data;
using Portfolio.Api.Domain;
using Portfolio.Api.Features.Graph;

namespace Portfolio.Api.Features.Nodes;

/// <summary>Create / update / delete / reorder nodes at any depth (admin only).</summary>
internal static class NodeEndpoints
{
    public static void MapNodeEndpoints(this RouteGroupBuilder admin)
    {
        var nodes = admin.MapGroup("/nodes");
        nodes.MapPost("/{parentId:guid}/children", Create);
        nodes.MapPut("/{id:guid}", Update);
        nodes.MapDelete("/{id:guid}", Delete);
        nodes.MapPost("/{id:guid}/move", Move);
    }

    private static async Task<Results<Created<NodeDto>, ValidationProblem, NotFound>> Create(
        Guid parentId, NodeInput input, PortfolioDbContext db, CancellationToken ct)
    {
        var validation = input.Validate();
        if (!validation.IsValid) return TypedResults.ValidationProblem(validation.Errors);

        var all = await db.Nodes.ToListAsync(ct);
        var parent = all.FirstOrDefault(n => n.Id == parentId);
        if (parent is null) return TypedResults.NotFound();

        var siblings = all.Where(n => n.ParentId == parentId).ToList();
        var node = new Node
        {
            ParentId = parentId,
            Type = Node.TypeForDepth(DepthOf(parent, all) + 1),
            Title = input.Title,
            SortOrder = siblings.Count == 0 ? 0 : siblings.Max(n => n.SortOrder) + 1
        };
        input.ApplyTo(node);

        db.Nodes.Add(node);
        await db.SaveChangesAsync(ct);
        return TypedResults.Created($"/api/admin/nodes/{node.Id}", NodeDto.From(node));
    }

    private static async Task<Results<Ok<NodeDto>, ValidationProblem, NotFound>> Update(
        Guid id, NodeInput input, PortfolioDbContext db, CancellationToken ct)
    {
        var validation = input.Validate();
        if (!validation.IsValid) return TypedResults.ValidationProblem(validation.Errors);

        var node = await db.Nodes.FindAsync([id], ct);
        if (node is null) return TypedResults.NotFound();

        input.ApplyTo(node);
        await db.SaveChangesAsync(ct);
        return TypedResults.Ok(NodeDto.From(node));
    }

    /// <summary>Deletes the node and its whole sub-tree.</summary>
    private static async Task<Results<Ok<DeleteResponse>, NotFound, ValidationProblem>> Delete(
        Guid id, PortfolioDbContext db, CancellationToken ct)
    {
        var all = await db.Nodes.ToListAsync(ct);
        var node = all.FirstOrDefault(n => n.Id == id);
        if (node is null) return TypedResults.NotFound();
        if (node.IsRoot)
            return TypedResults.ValidationProblem(new Dictionary<string, string[]> { ["id"] = ["The profile node cannot be deleted."] });

        var subtree = DescendantsOf(id, all).Append(node).ToList();
        db.Nodes.RemoveRange(subtree);
        await db.SaveChangesAsync(ct);

        await Renumber(node.ParentId, db, ct);
        return TypedResults.Ok(new DeleteResponse(node.ParentId!.Value, subtree.Count));
    }

    private static async Task<Results<NoContent, NotFound, ValidationProblem>> Move(
        Guid id, MoveRequest request, PortfolioDbContext db, CancellationToken ct)
    {
        if (request.Direction is not (-1 or 1))
            return TypedResults.ValidationProblem(new Dictionary<string, string[]> { ["direction"] = ["Use -1 (up) or 1 (down)."] });

        var node = await db.Nodes.FindAsync([id], ct);
        if (node is null || node.IsRoot) return TypedResults.NotFound();

        var siblings = await db.Nodes.Where(n => n.ParentId == node.ParentId).OrderBy(n => n.SortOrder).ToListAsync(ct);
        var from = siblings.IndexOf(node);
        var to = from + request.Direction;
        if (to >= 0 && to < siblings.Count)
        {
            (siblings[from], siblings[to]) = (siblings[to], siblings[from]);
            for (var i = 0; i < siblings.Count; i++) siblings[i].SortOrder = i;
            await db.SaveChangesAsync(ct);
        }
        return TypedResults.NoContent();
    }

    /* ---------- helpers ---------- */

    private static int DepthOf(Node node, List<Node> all)
    {
        var depth = 0;
        for (var parentId = node.ParentId; parentId is not null; parentId = all.First(n => n.Id == parentId).ParentId)
            depth++;
        return depth;
    }

    private static IEnumerable<Node> DescendantsOf(Guid id, List<Node> all)
    {
        foreach (var child in all.Where(n => n.ParentId == id))
        {
            yield return child;
            foreach (var grandChild in DescendantsOf(child.Id, all)) yield return grandChild;
        }
    }

    /// <summary>Keeps sibling order as 0, 1, 2 … after a delete.</summary>
    private static async Task Renumber(Guid? parentId, PortfolioDbContext db, CancellationToken ct)
    {
        var siblings = await db.Nodes.Where(n => n.ParentId == parentId).OrderBy(n => n.SortOrder).ToListAsync(ct);
        for (var i = 0; i < siblings.Count; i++) siblings[i].SortOrder = i;
        await db.SaveChangesAsync(ct);
    }
}