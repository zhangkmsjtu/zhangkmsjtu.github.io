---
layout: archive
title: "Publications"
permalink: /publications/
author_profile: true
---

{% if site.author.researchgate %}
  <a class="lab-external" href="{{ site.author.researchgate }}">More publications on ResearchGate ↗</a>
{% endif %}

{% include base_path %}

{% for post in site.publications reversed %}
  {% unless post.hidden %}
    {% include archive-single.html %}
  {% endunless %}
{% endfor %}

<img loading="lazy" src="/images/光波.png" alt="Optical wave diagram" />
