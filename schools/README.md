# Custom school folders

When a school is set to **Custom** for a module (Super Admin → Module types), the ERP opens:

```
schools/{school_name}/{module}/index.html?school={school_id}
```

`{school_name}` is the school's web name (slug), for example `sunrise-public-school`.
Schools set to **Default** open the shared page in `modules/{module}/index.html` instead.

Example included here: `schools/sunrise-public-school/exam/` is Sunrise Public School's custom Exam Centre.

To add a custom page: create the folder with the school's slug and the module key, put an `index.html` in it, then switch that module to **Custom** for the school.
