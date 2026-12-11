using Portfolio.Api.Domain;

namespace Portfolio.Api.Data;

/// <summary>
/// Starter content, inserted only when the database is empty.
/// 2022–2025 are placeholders — replace them from the admin editor.
/// </summary>
internal static class SeedData
{
    private sealed record Item(string Title, string Subtitle, string Body, string[]? Tags = null, Item[]? Children = null);

    public static Profile Profile() => new()
    {
        FirstName = "Derik",
        Surname = "Thabede",
        Email = "derikthabede@gmail.com",
        GithubUrl = "https://github.com/derikthabede-dev",
        LinkedinUrl = "https://www.linkedin.com/in/derikthabede",
        Theme = ThemeKeys.Default
    };

    public static IEnumerable<Node> Nodes()
    {
        var nodes = new List<Node>();
        Add(Tree, parentId: null, depth: 0, sortOrder: 0);
        return nodes;

        void Add(Item item, Guid? parentId, int depth, int sortOrder)
        {
            var node = new Node
            {
                ParentId = parentId,
                Type = Node.TypeForDepth(depth),
                Title = item.Title,
                Subtitle = item.Subtitle,
                Body = item.Body,
                Tags = [.. item.Tags ?? []],
                SortOrder = sortOrder
            };
            nodes.Add(node);

            var children = item.Children ?? [];
            for (var i = 0; i < children.Length; i++)
                Add(children[i], node.Id, depth + 1, i);
        }
    }

    private static Item Sample(string title, string subtitle) =>
        new(title, subtitle, "Replace with a real module, project or result.");

    private static readonly Item Tree = new(
        "Derik Thabede",
        "System Analyst · Johannesburg",
        "Analyst working where IT operations, data and governance meet.CMDB quality, application monitoring and turning messy data into clear decisions. Completing Honours studies at the University of Pretoria.",
        ["Systems Analysis & Architecture", "CMDB / ServiceNow", "Monitoring", "Data & Python", "Research"],
        [
            new("2022", "Foundations", "Sample year — replace with your own story.", ["Sample"],
            [
                new("Studies", "Core modules", "Sample chapter.", null, [Sample("Programming basics", "Sample entry"), Sample("Databases 101", "Sample entry")]),
                new("Projects", "First builds", "Sample chapter.", null, [Sample("Student project", "Sample entry")])
            ]),
            new("2023", "Building up", "Sample year — replace with your own story.", ["Sample"],
            [
                new("Studies", "Systems & data", "Sample chapter.", null, [Sample("Systems analysis", "Sample entry")]),
                new("Skills", "New tools", "Sample chapter.", null, [Sample("SQL", "Sample entry"), Sample("Excel modelling", "Sample entry")])
            ]),
            new("2024", "Momentum", "Sample year — replace with your own story.", ["Sample"],
            [
                new("Work", "Business analysis", "Sample chapter.", null, [Sample("Process mapping", "Sample entry")]),
                new("Certifications", "Proof of skill", "Sample chapter.", null, [Sample("Certificate", "Sample entry")])
            ]),
            new("2025", "Scaling impact", "Sample year — replace with your own story.", ["Sample"],
            [
                new("Work", "Operations & data", "Sample chapter.", null, [Sample("Data quality", "Sample entry")]),
                new("Honours", "Starting out", "Sample chapter.", null, [Sample("Research proposal", "Sample entry")])
            ]),
            new("2026", "Honours & OT data",
                "A year split between CMDB clean-up and application monitoring at work, and Honours research and data-science modules at university.",
                ["CMDB", "Monitoring", "Honours", "AI / XAI"],
            [
                new("CMDB Clean-up", "OT Regional Applications",
                    "Coordinating Product Specialists and the ServiceNow implementation to clean up configuration items across OT regional applications.",
                    ["ServiceNow", "Governance"],
                [
                    new("CI reconciliation", "Tracker vs SNOW", "Separating updates submitted from updates completed and validated in ServiceNow."),
                    new("Progress reporting", "Weekly updates", "Concise weekly updates with traceable totals and percentages."),
                    new("Decommissioning", "Lifecycle", "Tracking retired CIs so the CMDB reflects what is actually running.")
                ]),
                new("App Monitoring", "PROD standards",
                    "Standardised PROD application-monitoring documentation and workbooks: what is monitored, how, how often, thresholds and alerting.",
                    ["SolarWinds", "Documentation"],
                [
                    new("Monitoring workbooks", "Standard layout", "One consistent workbook format reused across applications."),
                    new("Config documents", "Monitoring overview", "A short monitoring section added to each application document.")
                ]),
                new("Honours Research", "INF780",
                    "A validated conceptual model for designing and evaluating game-based learning for Society 5.0 digital skills.",
                    ["SLR", "PRISMA", "GBL"],
                [
                    new("Systematic review", "44 studies", "PRISMA-based review that produced the themes behind the initial model."),
                    new("Model evaluation", "7 participants", "Refined and finalised the model from study-participant responses.")
                ]),
                new("Data Science", "INF791", "Ransomware detection with LLMs and explainable AI.", ["Python", "XAI"],
                [
                    new("LLM-XAI notebook", "Ransomware", "Transformer models with SHAP / LIME explanations on ransomware datasets.")
                ])
            ])
        ]);
}